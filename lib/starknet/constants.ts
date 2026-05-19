import { hash } from "starknet";

export const POOL_ID = "0x1";

export const CONTRACT_ADDRESS =
  "0x020d2431ba27021073cae53dab6d818b9e15f79e13639fd4f040f5b41a617fb6";

export const ZERO_D_TAKER =
  "0x4678eb497e96599c92b45f342c2bd284321fe219c60a9b6293d80f0fbfa61b5";

export const AVNU_ROUTER =
  "0x4270219d365d6b017231b52e92b3fb5d7c8378b05e9abc97724537a80e93b0f";

export const TOKENS = {
  STRK: {
    address:
      "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d",
    symbol: "STRK",
    decimals: 18,
  },
  USDC: {
    address:
      "0x033068f6539f8e6e6b131e6b2b814e6c34a5224bc66947c47dab9dfee93b35fb",
    symbol: "USDC",
    decimals: 6,
  },
} as const;

export const RPC_ENDPOINTS = [
  "https://starknet-mainnet.g.alchemy.com/starknet/version/rpc/v0_7/demo",
  "https://rpc.starknet.lava.build",
] as const;

export const SELECTORS = {
  get_pool_info: hash.getSelectorFromName("get_pool_info"),
  get_pool_reserves: hash.getSelectorFromName("get_pool_reserves"),
  is_oracle_fresh: hash.getSelectorFromName("is_oracle_fresh"),
  get_quote: hash.getSelectorFromName("get_quote"),
  update_oracle:
    "0x231c178b5628a705b91d92ad8f3d3f8f1ee5de772049637d48e7978d45cf8a5",
} as const;

export const EVENT_SELECTORS = {
  Swap: "0xe316f0d9d2a3affa97de1d99bb2aac0538e2666d0d8545545ead241ef0ccab",
} as const;

export const BASELINE_METRICS = {
  blockTimeSec: 2.67,
  updatesPerDay: 32000,
  strkPerUpdate: 0.046,
  strkPerDay: 1489,
  cairoStepsPerUpdate: 18805,
  l1DataGasPerUpdate: 768,
  storageSlotsPerUpdate: 9,
} as const;
