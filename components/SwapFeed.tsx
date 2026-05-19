"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSwaps } from "@/hooks/useSwaps";
import {
  formatCompactNumber,
  formatCompactUsd,
  formatPriceUsd,
  formatTxHash,
} from "@/lib/format";

export function SwapFeed() {
  const { swaps, loading, error } = useSwaps();

  return (
    <section className="border-b border-[var(--color-border)]">
      <div className="max-w-5xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-accent)]">
            the result
          </div>
          <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            AVNU users get tight quotes, on-chain, self-custodied.
          </h2>
          <p className="mt-4 text-[var(--color-fg-dim)] text-base leading-relaxed">
            Every swap below was routed through AVNU into 0dAMM in the last few
            minutes. The contract checks the trade against its most recent
            quote, settles atomically, and updates depth before the next refresh
            lands.
          </p>
        </div>

        <div className="mt-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elev)] overflow-hidden">
          <div className="px-5 py-3 border-b border-[var(--color-border)] flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--color-fg-muted)]">
            <span>recent swaps · pool 0x1</span>
            <span>
              {error
                ? "rpc · retrying"
                : loading
                  ? "polling…"
                  : `${swaps.length} shown · live`}
            </span>
          </div>
          {swaps.length === 0 && !loading ? (
            <div className="px-5 py-10 text-center font-mono text-sm text-[var(--color-fg-muted)]">
              No swaps in the recent block window. Watching…
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border-soft)]">
              <AnimatePresence initial={false}>
                {swaps.map((s) => (
                  <motion.li
                    key={s.txHash}
                    initial={{ opacity: 0, y: -8, backgroundColor: "rgba(34,211,238,0.06)" }}
                    animate={{ opacity: 1, y: 0, backgroundColor: "rgba(0,0,0,0)" }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="px-5 py-3 flex items-center gap-4 font-mono text-sm"
                  >
                    <span
                      className={`inline-flex shrink-0 items-center font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 rounded-sm ${
                        s.isStrkToUsdc
                          ? "text-red-300 bg-red-500/10"
                          : "text-emerald-300 bg-emerald-500/10"
                      }`}
                    >
                      {s.isStrkToUsdc ? "sell STRK" : "buy STRK"}
                    </span>
                    <span className="tabular-nums text-[var(--color-fg)] min-w-0 truncate">
                      {s.isStrkToUsdc
                        ? `${formatCompactNumber(s.amountInDisplay)} STRK → ${formatCompactUsd(s.amountOutDisplay)}`
                        : `${formatCompactUsd(s.amountInDisplay)} → ${formatCompactNumber(s.amountOutDisplay)} STRK`}
                    </span>
                    <span className="hidden sm:inline tabular-nums text-[var(--color-fg-dim)] ml-auto">
                      @ {formatPriceUsd(s.effectivePriceDisplay)}
                    </span>
                    <a
                      href={`https://voyager.online/tx/${s.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tabular-nums text-[var(--color-fg-muted)] hover:text-[var(--color-accent)] transition-colors"
                    >
                      {formatTxHash(s.txHash, 6, 4)}
                    </a>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
