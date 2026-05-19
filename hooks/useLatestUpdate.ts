"use client";

import { useEffect, useRef, useState } from "react";
import {
  getBlockNumber,
  getBlockWithTxs,
  getTxReceipt,
} from "@/lib/starknet/rpc";
import {
  CONTRACT_ADDRESS,
  SELECTORS,
  ZERO_D_TAKER,
} from "@/lib/starknet/constants";
import { decodeFee, feeToStrk } from "@/lib/starknet/decoders";

export type LatestUpdate = {
  txHash: string;
  blockNumber: number;
  feeStrk: number;
  steps: number | null;
  l1DataGas: number | null;
  l2Gas: number | null;
  timestamp: number;
} | null;

const POLL_MS = 3500;
const MAX_BLOCKS_SCAN = 6;

function sameAddr(a: string, b: string): boolean {
  try {
    return BigInt(a) === BigInt(b);
  } catch {
    return false;
  }
}

export function useLatestUpdate(): {
  latest: LatestUpdate;
  count: number;
  loading: boolean;
  error: string | null;
} {
  const [latest, setLatest] = useState<LatestUpdate>(null);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastHash = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    let backoff = POLL_MS;

    const findLatestUpdateTx = async (
      startBlock: number,
    ): Promise<{ hash: string; blockNumber: number; timestamp: number } | null> => {
      for (let i = 0; i < MAX_BLOCKS_SCAN; i++) {
        const bn = startBlock - i;
        if (bn < 0) break;
        try {
          const block = await getBlockWithTxs(bn);
          for (const tx of block.transactions) {
            const sender = tx.sender_address;
            const calldata = tx.calldata;
            if (!sender || !calldata) continue;
            if (!sameAddr(sender, ZERO_D_TAKER)) continue;
            const callsContract = calldata.some((slot, idx) => {
              if (idx + 2 >= calldata.length) return false;
              if (!sameAddr(slot, CONTRACT_ADDRESS)) return false;
              try {
                const selector = calldata[idx + 1];
                return sameAddr(selector, SELECTORS.update_oracle);
              } catch {
                return false;
              }
            });
            if (callsContract) {
              return {
                hash: tx.transaction_hash,
                blockNumber: block.block_number,
                timestamp: block.timestamp,
              };
            }
          }
        } catch {
          // continue scanning earlier blocks
        }
      }
      return null;
    };

    const tick = async () => {
      try {
        const latestBlock = await getBlockNumber();
        const found = await findLatestUpdateTx(latestBlock);
        if (!mounted) return;
        if (!found) {
          setLoading(false);
          setError(null);
          backoff = POLL_MS;
          return;
        }
        if (found.hash !== lastHash.current) {
          const receipt = await getTxReceipt(found.hash);
          if (!mounted) return;
          const { amountRaw, unit } = decodeFee(receipt);
          const feeStrk = feeToStrk(amountRaw, unit);
          const er = receipt.execution_resources ?? {};
          const dataAvail = er.data_availability;
          setLatest({
            txHash: found.hash,
            blockNumber: found.blockNumber,
            feeStrk,
            steps: er.steps ?? null,
            l1DataGas: er.l1_data_gas ?? dataAvail?.l1_data_gas ?? null,
            l2Gas: er.l2_gas ?? null,
            timestamp: found.timestamp,
          });
          lastHash.current = found.hash;
          setCount((c) => c + 1);
        }
        setLoading(false);
        setError(null);
        backoff = POLL_MS;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (mounted) setError((err as Error).message);
        backoff = Math.min(backoff * 2, 30_000);
      } finally {
        if (mounted) timer = setTimeout(tick, backoff);
      }
    };

    tick();

    return () => {
      mounted = false;
      clearTimeout(timer!);
    };
  }, []);

  return { latest, count, loading, error };
}
