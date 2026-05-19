import { TOKENS } from "./constants";

export type PoolInfo = {
  poolId: string;
  tokenBase: string;
  tokenQuote: string;
  oracle: string;
  bestBid: bigint;
  bestAsk: bigint;
  bidDepth: bigint;
  askDepth: bigint;
  lastUpdate: number;
  isPaused: boolean;
};

export function decodePoolInfo(felts: string[]): PoolInfo {
  if (felts.length < 10) {
    throw new Error(`get_pool_info returned ${felts.length} felts, expected >= 10`);
  }
  return {
    poolId: felts[0],
    tokenBase: felts[1],
    tokenQuote: felts[2],
    oracle: felts[3],
    bestBid: BigInt(felts[4]),
    bestAsk: BigInt(felts[5]),
    bidDepth: BigInt(felts[6]),
    askDepth: BigInt(felts[7]),
    lastUpdate: Number(BigInt(felts[8])),
    isPaused: BigInt(felts[9]) !== BigInt(0),
  };
}

const STRK_DECIMALS = TOKENS.STRK.decimals;
const USDC_DECIMALS = TOKENS.USDC.decimals;

export function formatPrice(raw: bigint): number {
  if (raw === BigInt(0)) return 0;
  const scaled = Number(raw) / 10 ** STRK_DECIMALS;
  return scaled;
}

export function formatStrkAmount(raw: bigint): number {
  return Number(raw) / 10 ** STRK_DECIMALS;
}

export function formatUsdcAmount(raw: bigint): number {
  return Number(raw) / 10 ** USDC_DECIMALS;
}

export function formatBaseDepth(raw: bigint): number {
  return formatStrkAmount(raw);
}

export type DecodedSwap = {
  txHash: string;
  blockNumber: number;
  poolId: string;
  trader: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: bigint;
  amountOut: bigint;
  effectivePrice: bigint;
  isStrkToUsdc: boolean;
  amountInDisplay: number;
  amountOutDisplay: number;
  effectivePriceDisplay: number;
};

export function decodeSwapEvent(ev: {
  transaction_hash: string;
  block_number: number;
  keys: string[];
  data: string[];
}): DecodedSwap | null {
  if (ev.keys.length < 3 || ev.data.length < 7) return null;
  const poolId = ev.keys[1];
  const trader = ev.keys[2];
  const tokenIn = ev.data[0];
  const tokenOut = ev.data[1];
  const amountIn = uint256FromFelts(ev.data[2], ev.data[3]);
  const amountOut = uint256FromFelts(ev.data[4], ev.data[5]);
  const effectivePrice = BigInt(ev.data[6]);

  const tokenInIsStrk = sameAddress(tokenIn, TOKENS.STRK.address);
  const tokenOutIsStrk = sameAddress(tokenOut, TOKENS.STRK.address);

  let amountInDisplay: number;
  let amountOutDisplay: number;
  if (tokenInIsStrk) {
    amountInDisplay = formatStrkAmount(amountIn);
    amountOutDisplay = formatUsdcAmount(amountOut);
  } else {
    amountInDisplay = formatUsdcAmount(amountIn);
    amountOutDisplay = formatStrkAmount(amountOut);
  }

  return {
    txHash: ev.transaction_hash,
    blockNumber: ev.block_number,
    poolId,
    trader,
    tokenIn,
    tokenOut,
    amountIn,
    amountOut,
    effectivePrice,
    isStrkToUsdc: tokenInIsStrk && !tokenOutIsStrk,
    amountInDisplay,
    amountOutDisplay,
    effectivePriceDisplay: formatPrice(effectivePrice),
  };
}

function uint256FromFelts(low: string, high: string): bigint {
  return BigInt(low) + (BigInt(high) << BigInt(128));
}

function sameAddress(a: string, b: string): boolean {
  try {
    return BigInt(a) === BigInt(b);
  } catch {
    return false;
  }
}

export function decodeFee(receipt: { actual_fee: { amount: string; unit: string } | string }): {
  amountRaw: bigint;
  unit: string;
} {
  if (typeof receipt.actual_fee === "string") {
    return { amountRaw: BigInt(receipt.actual_fee), unit: "FRI" };
  }
  return {
    amountRaw: BigInt(receipt.actual_fee.amount),
    unit: receipt.actual_fee.unit ?? "FRI",
  };
}

export function feeToStrk(amountRaw: bigint, unit: string): number {
  if (unit === "WEI") {
    return Number(amountRaw) / 1e18;
  }
  return Number(amountRaw) / 10 ** STRK_DECIMALS;
}
