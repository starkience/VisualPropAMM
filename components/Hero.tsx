"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { usePoolInfo } from "@/hooks/usePoolInfo";
import { formatPrice, formatStrkAmount } from "@/lib/starknet/decoders";
import { AnimatedNumber } from "./AnimatedNumber";
import {
  formatPriceUsd,
  formatRelativeTime,
  formatStrkAmount as fmtStrkLabel,
} from "@/lib/format";

export function Hero() {
  const { data, blockNumber, lastFetchedAt, error, loading } = usePoolInfo();

  const bid = data ? formatPrice(data.bestBid) : 0;
  const ask = data ? formatPrice(data.bestAsk) : 0;
  const mid = bid && ask ? (bid + ask) / 2 : 0;
  const spreadPct = bid && ask ? ((ask - bid) / mid) * 100 : 0;

  const bidDepth = data ? formatStrkAmount(data.bidDepth) : 0;
  const askDepth = data ? formatStrkAmount(data.askDepth) : 0;
  const maxDepth = Math.max(bidDepth, askDepth, 1);

  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState<number>(0);

  useEffect(() => {
    if (!data) return;
    const update = () => {
      const now = Date.now() / 1000;
      setSecondsSinceUpdate(Math.max(0, now - data.lastUpdate));
    };
    update();
    const id = setInterval(update, 100);
    return () => clearInterval(id);
  }, [data]);

  const isFresh = secondsSinceUpdate < 6;
  const isStale = secondsSinceUpdate > 30;

  return (
    <section className="relative overflow-hidden border-b border-[var(--color-border)]">
      <div className="absolute inset-0 grid-pattern opacity-60 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--color-bg)] pointer-events-none" />

      <div className="relative max-w-5xl mx-auto px-6 pt-20 pb-24 sm:pt-28 sm:pb-32">
        <div className="flex items-center gap-2 mb-6">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${isFresh ? "bg-emerald-400 pulse-dot" : isStale ? "bg-amber-400" : "bg-[var(--color-accent)]"}`}
          />
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-fg-muted)]">
            {error
              ? "rpc · error · retrying"
              : loading
                ? "rpc · connecting"
                : `starknet mainnet · pool 0x1 · ${isFresh ? "fresh" : isStale ? "paused" : "live"}`}
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-[var(--color-fg)] leading-[1.05] max-w-3xl">
          A live on-chain orderbook,
          <br />
          <span className="text-[var(--color-fg-dim)]">refreshed every Starknet block.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base sm:text-lg text-[var(--color-fg-dim)] leading-relaxed">
          0dAMM, the first propAMM live on Starknet, rewrites its quotes
          on-chain every ~2.7 seconds. Watch the book update below — every
          number here was read from mainnet a moment ago.
        </p>

        <div className="mt-12 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elev)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--color-border)] text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--color-fg-muted)]">
            <span>STRK / USDC · pool_id 0x1</span>
            <div className="flex items-center gap-4">
              <span>
                block{" "}
                <span className="text-[var(--color-fg-dim)]">
                  {blockNumber ? `#${blockNumber.toLocaleString()}` : "—"}
                </span>
              </span>
              <span>
                last refresh{" "}
                <span
                  className={
                    isFresh
                      ? "text-emerald-400"
                      : isStale
                        ? "text-amber-400"
                        : "text-[var(--color-fg-dim)]"
                  }
                >
                  {lastFetchedAt ? formatRelativeTime(secondsSinceUpdate) : "—"} ago
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--color-border)]">
            <BookSide
              side="bid"
              price={bid}
              depth={bidDepth}
              relativeDepth={bidDepth / maxDepth}
              loading={loading}
            />
            <BookSide
              side="ask"
              price={ask}
              depth={askDepth}
              relativeDepth={askDepth / maxDepth}
              loading={loading}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-t border-[var(--color-border)] bg-[var(--color-bg)]">
            <Metric label="mid" value={mid} format={(v) => formatPriceUsd(v)} loading={loading} />
            <Metric
              label="spread"
              value={spreadPct}
              format={(v) => `${v.toFixed(3)}%`}
              loading={loading}
            />
            <Metric
              label="total depth"
              value={bidDepth + askDepth}
              format={(v) => fmtStrkLabel(v)}
              loading={loading}
            />
            <Metric
              label="status"
              value={data?.isPaused ? 1 : 0}
              format={(v) => (v === 1 ? "paused" : "active")}
              loading={loading}
              valueClass={data?.isPaused ? "text-amber-400" : "text-emerald-400"}
              animated={false}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function BookSide({
  side,
  price,
  depth,
  relativeDepth,
  loading,
}: {
  side: "bid" | "ask";
  price: number;
  depth: number;
  relativeDepth: number;
  loading: boolean;
}) {
  const isBid = side === "bid";
  return (
    <div className="relative px-5 py-6 sm:py-8">
      <motion.div
        className={`absolute inset-y-0 ${isBid ? "right-0" : "left-0"}`}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(8, relativeDepth * 100)}%` }}
        transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
        style={{
          background: `linear-gradient(${isBid ? "to left" : "to right"}, ${
            isBid ? "rgba(52, 211, 153, 0.18)" : "rgba(248, 113, 113, 0.18)"
          }, transparent)`,
        }}
      />
      <div className="relative">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-fg-muted)]">
            {isBid ? "best bid" : "best ask"}
          </span>
          <span
            className={`font-mono text-[10px] uppercase tracking-[0.18em] ${isBid ? "text-emerald-400/70" : "text-red-400/70"}`}
          >
            {isBid ? "buying STRK" : "selling STRK"}
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          {loading ? (
            <span className="font-mono text-3xl text-[var(--color-fg-muted)]">—</span>
          ) : (
            <AnimatedNumber
              value={price}
              format={(v) => formatPriceUsd(v)}
              className={`font-mono text-3xl sm:text-4xl tabular-nums ${isBid ? "text-emerald-300" : "text-red-300"}`}
            />
          )}
          <span className="font-mono text-xs text-[var(--color-fg-muted)]">
            USDC / STRK
          </span>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs font-mono text-[var(--color-fg-dim)]">
          <span>depth</span>
          <AnimatedNumber
            value={depth}
            format={(v) => fmtStrkLabel(v)}
            className="tabular-nums"
            flashOnChange={false}
          />
        </div>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  format,
  loading,
  valueClass,
  animated = true,
}: {
  label: string;
  value: number;
  format: (v: number) => string;
  loading: boolean;
  valueClass?: string;
  animated?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-fg-muted)]">
        {label}
      </span>
      <span className={`font-mono text-sm tabular-nums mt-1 ${valueClass ?? "text-[var(--color-fg)]"}`}>
        {loading ? (
          "—"
        ) : animated ? (
          <AnimatedNumber value={value} format={format} flashOnChange={false} />
        ) : (
          format(value)
        )}
      </span>
    </div>
  );
}
