export function formatPriceUsd(price: number, opts?: { precision?: number }): string {
  const precision = opts?.precision ?? 5;
  if (!isFinite(price) || price === 0) return "—";
  return price.toLocaleString("en-US", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}

export function formatCompactUsd(usd: number): string {
  if (!isFinite(usd)) return "—";
  if (Math.abs(usd) >= 1_000_000) {
    return `$${(usd / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(usd) >= 1_000) {
    return `$${(usd / 1_000).toFixed(1)}k`;
  }
  if (Math.abs(usd) >= 1) {
    return `$${usd.toFixed(2)}`;
  }
  return `$${usd.toFixed(4)}`;
}

export function formatCompactNumber(n: number): string {
  if (!isFinite(n)) return "—";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toFixed(2);
}

export function formatStrkAmount(strk: number): string {
  if (!isFinite(strk)) return "—";
  if (Math.abs(strk) >= 1_000_000) return `${(strk / 1_000_000).toFixed(2)}M STRK`;
  if (Math.abs(strk) >= 1_000) return `${(strk / 1_000).toFixed(1)}k STRK`;
  return `${strk.toFixed(2)} STRK`;
}

export function formatTxHash(hash: string, head = 8, tail = 6): string {
  if (!hash) return "";
  if (hash.length <= head + tail + 2) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function formatRelativeTime(seconds: number): string {
  const abs = Math.abs(seconds);
  if (abs < 1) return "0.0s";
  if (abs < 10) return `${seconds.toFixed(1)}s`;
  if (abs < 60) return `${Math.round(seconds)}s`;
  if (abs < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
}

export function shortHexAddr(addr: string): string {
  if (!addr) return "";
  let normalized = addr;
  if (!normalized.startsWith("0x")) normalized = `0x${normalized}`;
  if (normalized.length <= 14) return normalized;
  return `${normalized.slice(0, 8)}…${normalized.slice(-4)}`;
}
