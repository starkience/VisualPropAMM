"use client";

import { useEffect, useRef, useState } from "react";
import { callContract, getBlockNumber } from "@/lib/starknet/rpc";
import {
  CONTRACT_ADDRESS,
  POOL_ID,
  SELECTORS,
} from "@/lib/starknet/constants";
import { decodePoolInfo, type PoolInfo } from "@/lib/starknet/decoders";

export type PoolInfoState = {
  data: PoolInfo | null;
  blockNumber: number | null;
  lastFetchedAt: number | null;
  error: string | null;
  loading: boolean;
};

const POLL_INTERVAL_MS = 1500;

export function usePoolInfo(): PoolInfoState {
  const [state, setState] = useState<PoolInfoState>({
    data: null,
    blockNumber: null,
    lastFetchedAt: null,
    error: null,
    loading: true,
  });
  const inFlight = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    let backoffMs = POLL_INTERVAL_MS;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      const ctrl = new AbortController();
      inFlight.current?.abort();
      inFlight.current = ctrl;
      try {
        const [felts, blockNumber] = await Promise.all([
          callContract(
            {
              contract_address: CONTRACT_ADDRESS,
              entry_point_selector: SELECTORS.get_pool_info,
              calldata: [POOL_ID],
            },
            "pending",
            ctrl.signal,
          ),
          getBlockNumber(ctrl.signal),
        ]);
        if (!mounted.current) return;
        const data = decodePoolInfo(felts);
        setState({
          data,
          blockNumber,
          lastFetchedAt: Date.now(),
          error: null,
          loading: false,
        });
        backoffMs = POLL_INTERVAL_MS;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (!mounted.current) return;
        setState((s) => ({
          ...s,
          error: (err as Error).message,
          loading: false,
        }));
        backoffMs = Math.min(backoffMs * 2, 15000);
      } finally {
        if (mounted.current) {
          timer = setTimeout(tick, backoffMs);
        }
      }
    };

    tick();

    return () => {
      mounted.current = false;
      inFlight.current?.abort();
      clearTimeout(timer!);
    };
  }, []);

  return state;
}
