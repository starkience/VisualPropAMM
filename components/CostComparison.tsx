"use client";

import { useMemo, useState } from "react";
import { useEvmGas } from "@/hooks/useEvmGas";
import { useStrkPrice } from "@/hooks/useStrkPrice";
import { BASELINE_METRICS } from "@/lib/starknet/constants";
import { formatCompactUsd } from "@/lib/format";

const SSTORE_GAS_PER_SLOT = 5_000;
const TX_BASE_GAS = 21_000;
const STATE_DIFF_BYTES_PER_UPDATE = 200;
const L1_CALLDATA_GAS_PER_BYTE = 16;

function evmGasPerUpdate(): number {
  return TX_BASE_GAS + BASELINE_METRICS.storageSlotsPerUpdate * SSTORE_GAS_PER_SLOT;
}

function l1UsdPerUpdate(ethGwei: number, ethUsd: number): number {
  const gas = evmGasPerUpdate();
  return (gas * ethGwei * 1e-9) * ethUsd;
}

function l2UsdPerUpdate(
  arbGwei: number,
  ethGwei: number,
  ethUsd: number,
): number {
  const gasCost = (evmGasPerUpdate() * arbGwei * 1e-9) * ethUsd;
  const l1DataCost =
    (STATE_DIFF_BYTES_PER_UPDATE *
      L1_CALLDATA_GAS_PER_BYTE *
      ethGwei *
      1e-9) *
    ethUsd;
  return gasCost + l1DataCost;
}

export function CostComparison() {
  const { ethGwei, arbGwei, ethUsd, ethStale, arbStale, ethUsdStale, loading } =
    useEvmGas();
  const { usd: strkUsd } = useStrkPrice();

  const daily = useMemo(() => {
    const n = BASELINE_METRICS.updatesPerDay;
    const starknet = BASELINE_METRICS.strkPerDay * strkUsd;
    const ethereum = n * l1UsdPerUpdate(ethGwei, ethUsd);
    const arbitrum = n * l2UsdPerUpdate(arbGwei, ethGwei, ethUsd);
    return { starknet, ethereum, arbitrum };
  }, [ethGwei, arbGwei, ethUsd, strkUsd]);

  const ratioL1 = daily.ethereum / Math.max(daily.starknet, 1);
  const ratioL2 = daily.arbitrum / Math.max(daily.starknet, 1);

  return (
    <section className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
      <div className="max-w-5xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-accent)]">
            the economics
          </div>
          <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            This workload costs{" "}
            <span className="text-[var(--color-accent)] tabular-nums">
              {formatCompactUsd(daily.starknet)}
            </span>{" "}
            a day on Starknet.
          </h2>
          <p className="mt-4 text-[var(--color-fg-dim)] text-base leading-relaxed">
            The same {BASELINE_METRICS.updatesPerDay.toLocaleString()}{" "}
            book refreshes — nine storage writes apiece — would cost{" "}
            <span className="text-[var(--color-fg)] tabular-nums">
              {formatCompactUsd(daily.arbitrum)}
            </span>{" "}
            on a typical L2, and{" "}
            <span className="text-[var(--color-fg)] tabular-nums">
              {formatCompactUsd(daily.ethereum)}
            </span>{" "}
            on Ethereum L1. The propAMM design only pencils where state writes
            are cheap.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <CostCard
            chain="Starknet"
            tag="propAMM lives here"
            daily={daily.starknet}
            relative={1}
            highlight
            tooltip={`${BASELINE_METRICS.strkPerDay.toLocaleString()} STRK/day × $${strkUsd.toFixed(3)} per STRK · measured from mainnet`}
            note={`STRK ${strkUsd ? `$${strkUsd.toFixed(3)}` : "—"}`}
            loading={loading || !strkUsd}
            stale={false}
          />
          <CostCard
            chain="Arbitrum"
            tag={`≈ ${ratioL2.toFixed(0)}× more expensive`}
            daily={daily.arbitrum}
            relative={Math.min(1, daily.starknet / daily.arbitrum)}
            tooltip={`${BASELINE_METRICS.updatesPerDay.toLocaleString()} txs/day × (${evmGasPerUpdate().toLocaleString()} gas × ${arbGwei.toFixed(3)} gwei + ${STATE_DIFF_BYTES_PER_UPDATE}-byte L1 data × ${L1_CALLDATA_GAS_PER_BYTE} gas × ${ethGwei.toFixed(1)} gwei) × $${ethUsd.toFixed(0)}/ETH`}
            note={`arb ${arbGwei.toFixed(3)} gwei · eth ${ethGwei.toFixed(1)} gwei`}
            loading={loading}
            stale={arbStale}
          />
          <CostCard
            chain="Ethereum L1"
            tag={`≈ ${ratioL1.toLocaleString(undefined, { maximumFractionDigits: 0 })}× more expensive`}
            daily={daily.ethereum}
            relative={Math.min(1, daily.starknet / daily.ethereum)}
            tooltip={`${BASELINE_METRICS.updatesPerDay.toLocaleString()} txs/day × ${evmGasPerUpdate().toLocaleString()} gas × ${ethGwei.toFixed(1)} gwei × $${ethUsd.toFixed(0)}/ETH`}
            note={`eth ${ethGwei.toFixed(1)} gwei · $${ethUsd.toFixed(0)}/ETH`}
            loading={loading}
            stale={ethStale || ethUsdStale}
          />
        </div>

        <div className="mt-6 font-mono text-[11px] text-[var(--color-fg-muted)]">
          methodology: per-update gas modeled as 21k base + 9 × 5k SSTORE for an
          EVM equivalent. L2 adds a 200-byte state-diff post to L1 calldata.
          Live gas prices from Etherscan + Arbitrum RPC. Hover any card for the
          full formula.
        </div>
      </div>
    </section>
  );
}

function CostCard({
  chain,
  tag,
  daily,
  relative,
  highlight = false,
  tooltip,
  note,
  loading,
  stale,
}: {
  chain: string;
  tag: string;
  daily: number;
  relative: number;
  highlight?: boolean;
  tooltip: string;
  note?: string;
  loading: boolean;
  stale: boolean;
}) {
  const [showTip, setShowTip] = useState(false);
  return (
    <div
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      onFocus={() => setShowTip(true)}
      onBlur={() => setShowTip(false)}
      tabIndex={0}
      className={`relative rounded-xl border p-6 transition-colors outline-none ${
        highlight
          ? "border-[var(--color-accent-dim)] bg-[var(--color-bg-elev)]"
          : "border-[var(--color-border)] bg-[var(--color-bg-elev)] hover:border-[var(--color-fg-muted)]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-fg-muted)]">
          {chain}
        </span>
        {stale ? (
          <span className="font-mono text-[10px] text-amber-400/80">
            stale gas
          </span>
        ) : null}
      </div>
      <div
        className={`mt-3 font-mono text-3xl tabular-nums ${highlight ? "text-[var(--color-accent)]" : "text-[var(--color-fg)]"}`}
      >
        {loading ? "—" : formatCompactUsd(daily)}
      </div>
      <div className="mt-1 font-mono text-xs text-[var(--color-fg-muted)]">
        {tag} <span className="text-[var(--color-fg-dim)]">/ day</span>
      </div>
      <div className="mt-5 h-1 rounded-full bg-[var(--color-border)] overflow-hidden">
        <div
          className={`h-full ${highlight ? "bg-[var(--color-accent)]" : "bg-[var(--color-fg-muted)]"}`}
          style={{ width: `${Math.max(2, relative * 100)}%` }}
        />
      </div>
      {note ? (
        <div className="mt-3 font-mono text-[11px] text-[var(--color-fg-muted)]">
          {note}
        </div>
      ) : null}
      {showTip ? (
        <div className="absolute left-4 right-4 -bottom-2 translate-y-full z-10 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[11px] font-mono text-[var(--color-fg-dim)] leading-relaxed shadow-lg">
          {tooltip}
        </div>
      ) : null}
    </div>
  );
}
