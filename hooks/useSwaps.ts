"use client";

import { useEffect, useRef, useState } from "react";
import { getBlockNumber, getEvents } from "@/lib/starknet/rpc";
import { CONTRACT_ADDRESS, EVENT_SELECTORS } from "@/lib/starknet/constants";
import { decodeSwapEvent, type DecodedSwap } from "@/lib/starknet/decoders";

const POLL_MS = 4000;
const LOOKBACK_BLOCKS = 800;
const MAX_KEEP = 12;

export function useSwaps(): { swaps: DecodedSwap[]; loading: boolean; error: string | null } {
  const [swaps, setSwaps] = useState<DecodedSwap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seenHashes = useRef<Set<string>>(new Set());
  const fromBlock = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    let backoff = POLL_MS;

    const tick = async () => {
      try {
        const latest = await getBlockNumber();
        const from = fromBlock.current ?? Math.max(0, latest - LOOKBACK_BLOCKS);
        if (!mounted) return;

        const { events } = await getEvents({
          from_block: { block_number: from },
          to_block: "latest",
          address: CONTRACT_ADDRESS,
          keys: [[EVENT_SELECTORS.Swap]],
          chunk_size: 200,
        });

        const decoded: DecodedSwap[] = [];
        for (const ev of events) {
          if (seenHashes.current.has(ev.transaction_hash)) continue;
          const d = decodeSwapEvent(ev);
          if (d) {
            decoded.push(d);
            seenHashes.current.add(ev.transaction_hash);
          }
        }

        if (decoded.length > 0 && mounted) {
          decoded.sort((a, b) => b.blockNumber - a.blockNumber);
          setSwaps((prev) => {
            const merged = [...decoded, ...prev].slice(0, MAX_KEEP);
            return merged;
          });
        }

        fromBlock.current = latest + 1;
        if (mounted) {
          setLoading(false);
          setError(null);
        }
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

  return { swaps, loading, error };
}
