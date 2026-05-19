"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useBlockStream } from "@/hooks/useBlockStream";
import { useSwaps } from "@/hooks/useSwaps";
import { BASELINE_METRICS } from "@/lib/starknet/constants";
import { formatRelativeTime } from "@/lib/format";

export function BlockStream() {
  const { blocks, latestBlockTimestamp, loading, error } = useBlockStream();
  const { swaps } = useSwaps();

  const [nowSec, setNowSec] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const id = setInterval(() => setNowSec(Date.now() / 1000), 100);
    return () => clearInterval(id);
  }, []);

  const swapsByBlock = useMemo(() => {
    const m = new Map<number, number>();
    for (const s of swaps) m.set(s.blockNumber, (m.get(s.blockNumber) ?? 0) + 1);
    return m;
  }, [swaps]);

  const sinceLatest = latestBlockTimestamp ? nowSec - latestBlockTimestamp : 0;
  const nextBlockIn = latestBlockTimestamp
    ? Math.max(0, BASELINE_METRICS.blockTimeSec - sinceLatest)
    : null;

  return (
    <section className="border-b border-[var(--color-border)]">
      <div className="max-w-5xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-accent)]">
            the rhythm
          </div>
          <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            Every ~2.67 seconds, a new Starknet block — and a fresh quote.
          </h2>
          <p className="mt-4 text-[var(--color-fg-dim)] text-base leading-relaxed">
            Below: the last twelve mainnet blocks. Highlighted tiles are blocks
            in which 0D&apos;s taker posted a new oracle update; the{" "}
            <span className="text-[var(--color-fg)]">↓</span> badge marks blocks
            that also settled AVNU swaps against 0dAMM. The whole strip
            advances roughly once per block.
          </p>
        </div>

        <div className="mt-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elev)] overflow-hidden">
          <div className="px-5 py-3 border-b border-[var(--color-border)] flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--color-fg-muted)]">
            <span>starknet mainnet · recent blocks</span>
            <span className="flex items-center gap-2">
              {error ? (
                <span>rpc · retrying</span>
              ) : loading ? (
                <span>scanning…</span>
              ) : nextBlockIn !== null ? (
                <>
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      nextBlockIn < 0.3
                        ? "bg-[var(--color-accent)] pulse-dot"
                        : "bg-[var(--color-fg-muted)]"
                    }`}
                  />
                  <span className="text-[var(--color-fg-dim)] tabular-nums">
                    next block in {nextBlockIn.toFixed(1)}s
                  </span>
                </>
              ) : (
                <span>—</span>
              )}
            </span>
          </div>
          <div className="overflow-x-auto">
            <div className="flex gap-2 px-5 py-5 min-w-max">
              {blocks.length === 0 && loading ? (
                <div className="w-full text-center font-mono text-sm text-[var(--color-fg-muted)] py-6">
                  Scanning recent blocks…
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {blocks.map((b) => {
                    const swapCount = swapsByBlock.get(b.blockNumber) ?? 0;
                    const ageSec = Math.max(0, nowSec - b.timestamp);
                    return (
                      <motion.div
                        key={b.blockNumber}
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
                        className={`shrink-0 w-[132px] rounded-md border px-3 py-3 font-mono text-[11px] ${
                          b.hasOracleUpdate
                            ? "border-[var(--color-accent-dim)] bg-[var(--color-bg)]"
                            : "border-[var(--color-border)] bg-[var(--color-bg)]"
                        }`}
                      >
                        <div className="flex items-baseline justify-between">
                          <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-fg-muted)]">
                            block
                          </span>
                          <span className="text-[10px] text-[var(--color-fg-muted)] tabular-nums">
                            {formatRelativeTime(ageSec)}
                          </span>
                        </div>
                        <div className="mt-1 text-[var(--color-fg)] tabular-nums">
                          #{b.blockNumber.toLocaleString()}
                        </div>
                        <div className="mt-2.5 flex flex-col gap-1">
                          <span
                            className={`flex items-center gap-1.5 ${
                              b.hasOracleUpdate
                                ? "text-[var(--color-accent)]"
                                : "text-[var(--color-fg-muted)]"
                            }`}
                          >
                            <span className="text-sm leading-none">↻</span>
                            <span>
                              {b.hasOracleUpdate ? "oracle update" : "no update"}
                            </span>
                          </span>
                          <span
                            className={`flex items-center gap-1.5 ${
                              swapCount > 0
                                ? "text-[var(--color-fg)]"
                                : "text-[var(--color-fg-muted)]"
                            }`}
                          >
                            <span className="text-sm leading-none">↓</span>
                            <span>
                              {swapCount > 0
                                ? `${swapCount} swap${swapCount > 1 ? "s" : ""}`
                                : "no swaps"}
                            </span>
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
          <div className="px-5 py-3 border-t border-[var(--color-border)] flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-mono text-[var(--color-fg-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-sm border border-[var(--color-accent-dim)]" />
              oracle update landed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-sm border border-[var(--color-border)]" />
              no update this block
            </span>
            <span className="ml-auto text-[var(--color-fg-dim)]">
              {BASELINE_METRICS.storageSlotsPerUpdate} storage writes per update ·{" "}
              {BASELINE_METRICS.cairoStepsPerUpdate.toLocaleString()} Cairo steps
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
