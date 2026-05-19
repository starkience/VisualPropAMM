"use client";

import { useEffect, useState } from "react";

export type StrkPriceState = {
  usd: number;
  stale: boolean;
  loading: boolean;
};

const POLL_MS = 60_000;

export function useStrkPrice(): StrkPriceState {
  const [state, setState] = useState<StrkPriceState>({
    usd: 0.05,
    stale: true,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;
    const tick = async () => {
      try {
        const res = await fetch("/api/strk-price", { cache: "no-store" });
        const json = (await res.json()) as { usd: number; stale: boolean };
        if (!mounted) return;
        setState({ usd: json.usd, stale: !!json.stale, loading: false });
      } catch {
        if (!mounted) return;
        setState((s) => ({ ...s, stale: true, loading: false }));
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
