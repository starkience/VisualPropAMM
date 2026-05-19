"use client";

import { useEffect, useState } from "react";

export type EvmGasState = {
  ethGwei: number;
  arbGwei: number;
  ethUsd: number;
  ethStale: boolean;
  arbStale: boolean;
  ethUsdStale: boolean;
  loading: boolean;
};

const POLL_MS = 60_000;

export function useEvmGas(): EvmGasState {
  const [state, setState] = useState<EvmGasState>({
    ethGwei: 8,
    arbGwei: 0.01,
    ethUsd: 3500,
    ethStale: true,
    arbStale: true,
    ethUsdStale: true,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;
    const tick = async () => {
      try {
        const res = await fetch("/api/evm-gas", { cache: "no-store" });
        const json = await res.json();
        if (!mounted) return;
        setState({
          ethGwei: json.ethGwei,
          arbGwei: json.arbGwei,
          ethUsd: json.ethUsd,
          ethStale: !!json.ethStale,
          arbStale: !!json.arbStale,
          ethUsdStale: !!json.ethUsdStale,
          loading: false,
        });
      } catch {
        if (!mounted) return;
        setState((s) => ({ ...s, loading: false }));
      }
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  return state;
}
