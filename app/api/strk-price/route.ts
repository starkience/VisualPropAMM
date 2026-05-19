import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const FALLBACK_USD = 0.05;
const COINGECKO_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=starknet&vs_currencies=usd";

let cache: { value: number; ts: number; stale: boolean } | null = null;
const CACHE_TTL_MS = 45_000;

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({ usd: cache.value, stale: cache.stale, cached: true });
  }
  try {
    const res = await fetch(COINGECKO_URL, { next: { revalidate: 0 } });
    if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
    const json = (await res.json()) as { starknet?: { usd?: number } };
    const usd = json?.starknet?.usd;
    if (typeof usd !== "number" || !isFinite(usd)) {
      throw new Error("CoinGecko returned no usd price");
    }
    cache = { value: usd, ts: now, stale: false };
    return NextResponse.json({ usd, stale: false, cached: false });
  } catch (err) {
    const usd = cache?.value ?? FALLBACK_USD;
    cache = { value: usd, ts: now, stale: true };
    return NextResponse.json({
      usd,
      stale: true,
      cached: false,
      error: (err as Error).message,
    });
  }
}
