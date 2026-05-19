"use client";

import { useEffect, useRef, useState } from "react";
import { getBlockNumber, getBlockWithTxs } from "@/lib/starknet/rpc";
import {
  CONTRACT_ADDRESS,
  SELECTORS,
  ZERO_D_TAKER,
} from "@/lib/starknet/constants";

export type StreamBlock = {
  blockNumber: number;
  timestamp: number;
  hasOracleUpdate: boolean;
  oracleTxHash?: string;
};

const WINDOW_SIZE = 12;
const POLL_MS = 1500;

function sameAddr(a: string, b: string): boolean {
  try {
    return BigInt(a) === BigInt(b);
  } catch {
    return false;
  }
}

async function fetchStreamBlock(bn: number): Promise<StreamBlock | null> {
  try {
    const block = await getBlockWithTxs(bn);
    let hasOracleUpdate = false;
    let oracleTxHash: string | undefined;
    for (const tx of block.transactions) {
      const sender = tx.sender_address;
      const calldata = tx.calldata;
      if (!sender || !calldata) continue;
      if (!sameAddr(sender, ZERO_D_TAKER)) continue;
      const callsContract = calldata.some((slot, idx) => {
        if (idx + 2 >= calldata.length) return false;
        if (!sameAddr(slot, CONTRACT_ADDRESS)) return false;
        try {
          return sameAddr(calldata[idx + 1], SELECTORS.update_oracle);
        } catch {
          return false;
        }
      });
      if (callsContract) {
        hasOracleUpdate = true;
        oracleTxHash = tx.transaction_hash;
        break;
      }
    }
    return {
      blockNumber: block.block_number,
      timestamp: block.timestamp,
      hasOracleUpdate,
      oracleTxHash,
    };
  } catch {
    return null;
  }
}

export function useBlockStream(): {
  blocks: StreamBlock[];
  latestBlockTimestamp: number | null;
  loading: boolean;
  error: string | null;
} {
  const [blocks, setBlocks] = useState<StreamBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastSeen = useRef<number>(-1);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    let backoff = POLL_MS;

    const tick = async () => {
      try {
        const latest = await getBlockNumber();
        if (!mounted) return;

        const startFrom =
          lastSeen.current < 0
            ? Math.max(0, latest - WINDOW_SIZE + 1)
            : lastSeen.current + 1;

        const targets: number[] = [];
        for (let bn = startFrom; bn <= latest; bn++) targets.push(bn);
        const capped = targets.slice(-WINDOW_SIZE);

        if (capped.length > 0) {
          const fetched = await Promise.all(capped.map(fetchStreamBlock));
          const good = fetched.filter((b): b is StreamBlock => b !== null);
          if (good.length > 0 && mounted) {
            setBlocks((prev) => {
              const merged = [...prev];
              for (const b of good) {
                if (!merged.some((x) => x.blockNumber === b.blockNumber)) {
                  merged.push(b);
                }
              }
              merged.sort((a, b) => b.blockNumber - a.blockNumber);
              return merged.slice(0, WINDOW_SIZE);
            });
          }
          lastSeen.current = latest;
        }

        if (mounted) {
          setLoading(false);
          setError(null);
        }
        backoff = POLL_MS;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (mounted) setError((err as Error).message);
        backoff = Math.min(backoff * 2, 15_000);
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

  const latestBlockTimestamp = blocks[0]?.timestamp ?? null;
  return { blocks, latestBlockTimestamp, loading, error };
}
