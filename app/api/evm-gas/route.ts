import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const ETHERSCAN_KEY = process.env.ETHERSCAN_API_KEY;
const ETHERSCAN_BASE =
  "https://api.etherscan.io/api?module=gastracker&action=gasoracle";
const ETHERSCAN = ETHERSCAN_KEY
  ? `${ETHERSCAN_BASE}&apikey=${ETHERSCAN_KEY}`
  : ETHERSCAN_BASE;
const ARB_GAS = "https://arb1.arbitrum.io/rpc";
const ETH_PRICE_API =
  "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd";

let cache: { payload: unknown; ts: number } | null = null;
const TTL_MS = 60_000;

type EtherscanResponse = {
  status: string;
  result?: {
    SafeGasPrice?: string;
    ProposeGasPrice?: string;
    FastGasPrice?: string;
    suggestBaseFee?: string;
  };
};

type CoinGeckoResponse = { ethereum?: { usd?: number } };

async function getEthGwei(): Promise<number> {
  const res = await fetch(ETHERSCAN, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Etherscan HTTP ${res.status}`);
  const json = (await res.json()) as EtherscanResponse;
  const gp = json?.result?.ProposeGasPrice ?? json?.result?.SafeGasPrice;
  const n = gp ? Number(gp) : NaN;
  if (!isFinite(n)) throw new Error("Etherscan returned no gas price");
  return n;
}

async function getArbGwei(): Promise<number> {
  const res = await fetch(ARB_GAS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_gasPrice",
      params: [],
    }),
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Arb RPC HTTP ${res.status}`);
  const json = (await res.json()) as { result?: string };
  if (!json.result) throw new Error("Arb RPC returned no result");
  const wei = BigInt(json.result);
  return Number(wei) / 1e9;
}

async function getEthUsd(): Promise<number> {
  const res = await fetch(ETH_PRICE_API, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`CG eth HTTP ${res.status}`);
  const json = (await res.json()) as CoinGeckoResponse;
  const usd = json?.ethereum?.usd;
  if (typeof usd !== "number" || !isFinite(usd)) {
    throw new Error("CG returned no eth usd");
  }
  return usd;
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.ts < TTL_MS) {
    return NextResponse.json({ ...(cache.payload as object), cached: true });
  }

  const [ethRes, arbRes, ethUsdRes] = await Promise.allSettled([
    getEthGwei(),
    getArbGwei(),
    getEthUsd(),
  ]);

  const ethGwei = ethRes.status === "fulfilled" ? ethRes.value : 8;
  const arbGwei = arbRes.status === "fulfilled" ? arbRes.value : 0.01;
  const ethUsd = ethUsdRes.status === "fulfilled" ? ethUsdRes.value : 3500;

  const payload = {
    ethGwei,
    arbGwei,
    ethUsd,
    ethStale: ethRes.status !== "fulfilled",
    arbStale: arbRes.status !== "fulfilled",
    ethUsdStale: ethUsdRes.status !== "fulfilled",
    updatedAt: now,
  };

  cache = { payload, ts: now };
  return NextResponse.json({ ...payload, cached: false });
}
