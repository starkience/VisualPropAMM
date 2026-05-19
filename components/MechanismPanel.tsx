"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { useLatestUpdate } from "@/hooks/useLatestUpdate";
import { useStrkPrice } from "@/hooks/useStrkPrice";
import { BASELINE_METRICS } from "@/lib/starknet/constants";
import { formatCompactUsd, formatTxHash } from "@/lib/format";

export function MechanismPanel() {
  const { latest, loading, error } = useLatestUpdate();
  const { usd: strkUsd } = useStrkPrice();

  const refreshesToday = useEstimatedRefreshesToday();

  const dailyStrk = BASELINE_METRICS.strkPerDay;
  const dailyUsd = dailyStrk * strkUsd;
  const perUpdateStrk = BASELINE_METRICS.strkPerUpdate;
  const perUpdateUsd = perUpdateStrk * strkUsd;

  return (
    <section className="border-b border-[var(--color-border)]">
      <div className="max-w-5xl mx-auto px-6 py-20">
        <SectionHeader
          eyebrow="the mechanism"
          title="Every block, 0D rewrites nine storage slots."
          body="An off-chain pricing engine watches the spot market, derives a fresh book, and posts it on-chain as a single transaction. The contract verifies the update and accepts swaps against the new quote until the next block lands."
        />

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-px bg-[var(--color-border)] rounded-xl overflow-hidden border border-[var(--color-border)]">
          <StatCell
            label="refreshes today"
            value={refreshesToday.toLocaleString()}
            sub={`≈ ${BASELINE_METRICS.updatesPerDay.toLocaleString()}/day baseline`}
          />
          <StatCell
            label="cost per refresh"
            value={`${perUpdateStrk} STRK`}
            sub={`${formatCompactUsd(perUpdateUsd)} · ${BASELINE_METRICS.cairoStepsPerUpdate.toLocaleString()} Cairo steps`}
          />
          <StatCell
            label="cost per day"
            value={`${dailyStrk.toLocaleString()} STRK`}
            sub={formatCompactUsd(dailyUsd)}
            accent
          />
        </div>

        <div className="mt-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elev)] overflow-hidden">
          <div className="px-5 py-3 border-b border-[var(--color-border)] flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--color-fg-muted)]">
            <span>most recent oracle update</span>
            <span>
              {error
                ? "rpc · retrying"
                : loading
                  ? "scanning…"
                  : latest
                    ? "from 0D taker"
                    : "no update in last 6 blocks"}
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={latest?.txHash ?? "empty"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-4 px-5 py-4 text-sm font-mono"
            >
              <Field
                label="tx"
                value={latest ? formatTxHash(latest.txHash) : "—"}
                href={
                  latest
                    ? `https://voyager.online/tx/${latest.txHash}`
                    : undefined
                }
              />
              <Field
                label="block"
                value={latest ? `#${latest.blockNumber.toLocaleString()}` : "—"}
              />
              <Field
                label="fee"
                value={
                  latest
                    ? `${latest.feeStrk.toFixed(4)} STRK`
                    : "—"
                }
                sub={
                  latest ? formatCompactUsd(latest.feeStrk * strkUsd) : undefined
                }
              />
              <Field
                label="storage writes"
                value={`${BASELINE_METRICS.storageSlotsPerUpdate} slots`}
                sub={
                  latest?.l1DataGas != null
                    ? `${latest.l1DataGas} L1 data gas`
                    : `${BASELINE_METRICS.l1DataGasPerUpdate} L1 data gas`
                }
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function useEstimatedRefreshesToday(): number {
  const [n, setN] = useState(() => estimateToday());
  useEffect(() => {
    const id = setInterval(() => setN(estimateToday()), 1500);
    return () => clearInterval(id);
  }, []);
  return n;
}

function estimateToday(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setUTCHours(0, 0, 0, 0);
  const secsSinceMidnight = (now.getTime() - midnight.getTime()) / 1000;
  return Math.floor(secsSinceMidnight / BASELINE_METRICS.blockTimeSec);
}

function SectionHeader({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <div className="max-w-2xl">
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-accent)]">
        {eyebrow}
      </div>
      <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
        {title}
      </h2>
      <p className="mt-4 text-[var(--color-fg-dim)] text-base leading-relaxed">
        {body}
      </p>
    </div>
  );
}

function StatCell({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="bg-[var(--color-bg-elev)] px-5 py-6">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-fg-muted)]">
        {label}
      </div>
      <div
        className={`mt-2 font-mono text-2xl tabular-nums ${accent ? "text-[var(--color-accent)]" : "text-[var(--color-fg)]"}`}
      >
        {value}
      </div>
      {sub ? (
        <div className="mt-1 font-mono text-xs text-[var(--color-fg-muted)]">
          {sub}
        </div>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
  sub,
  href,
}: {
  label: string;
  value: string;
  sub?: string;
  href?: string;
}) {
  const content = (
    <>
      <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-fg-muted)]">
        {label}
      </div>
      <div className="mt-1 text-[var(--color-fg)] tabular-nums">{value}</div>
      {sub ? (
        <div className="mt-0.5 text-[11px] text-[var(--color-fg-muted)]">
          {sub}
        </div>
      ) : null}
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="block hover:text-[var(--color-accent)] transition-colors"
      >
        {content}
      </a>
    );
  }
  return <div>{content}</div>;
}
