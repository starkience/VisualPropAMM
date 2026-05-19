import { RPC_ENDPOINTS } from "./constants";

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params: unknown;
};

type JsonRpcResponse<T> = {
  jsonrpc: "2.0";
  id: number;
  result?: T;
  error?: { code: number; message: string };
};

let requestId = 0;
let preferredEndpointIdx = 0;

async function callOnce<T>(
  endpoint: string,
  method: string,
  params: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const body: JsonRpcRequest = {
    jsonrpc: "2.0",
    id: ++requestId,
    method,
    params,
  };
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}: ${res.statusText}`);
  }
  const json = (await res.json()) as JsonRpcResponse<T>;
  if (json.error) {
    throw new Error(`RPC ${method} error ${json.error.code}: ${json.error.message}`);
  }
  if (json.result === undefined) {
    throw new Error(`RPC ${method} returned no result`);
  }
  return json.result;
}

export async function rpc<T>(
  method: string,
  params: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const order = [
    RPC_ENDPOINTS[preferredEndpointIdx],
    ...RPC_ENDPOINTS.filter((_, i) => i !== preferredEndpointIdx),
  ];
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const endpoint = order[i];
    try {
      const result = await callOnce<T>(endpoint, method, params, signal);
      preferredEndpointIdx = RPC_ENDPOINTS.indexOf(endpoint);
      return result;
    } catch (err) {
      lastErr = err;
      if ((err as { name?: string })?.name === "AbortError") throw err;
    }
  }
  throw lastErr ?? new Error(`All RPC endpoints failed for ${method}`);
}

export type CallContractParams = {
  contract_address: string;
  entry_point_selector: string;
  calldata: string[];
};

export async function callContract(
  params: CallContractParams,
  blockId: "latest" | "pending" = "pending",
  signal?: AbortSignal,
): Promise<string[]> {
  return rpc<string[]>(
    "starknet_call",
    [params, blockId],
    signal,
  );
}

export type GetEventsFilter = {
  from_block: { block_number: number } | "latest";
  to_block: { block_number: number } | "latest";
  address?: string;
  keys?: string[][];
  chunk_size: number;
  continuation_token?: string;
};

export type RawEvent = {
  block_hash: string;
  block_number: number;
  transaction_hash: string;
  from_address: string;
  keys: string[];
  data: string[];
};

export async function getEvents(
  filter: GetEventsFilter,
  signal?: AbortSignal,
): Promise<{ events: RawEvent[]; continuation_token?: string }> {
  return rpc("starknet_getEvents", [filter], signal);
}

export async function getBlockNumber(signal?: AbortSignal): Promise<number> {
  return rpc<number>("starknet_blockNumber", [], signal);
}

export type BlockWithTxs = {
  block_number: number;
  block_hash: string;
  timestamp: number;
  transactions: Array<{
    transaction_hash: string;
    type: string;
    sender_address?: string;
    calldata?: string[];
  }>;
};

export async function getBlockWithTxs(
  blockNumber: number | "pending" | "latest",
  signal?: AbortSignal,
): Promise<BlockWithTxs> {
  const blockId =
    typeof blockNumber === "number" ? { block_number: blockNumber } : blockNumber;
  return rpc<BlockWithTxs>("starknet_getBlockWithTxs", [blockId], signal);
}

export type TxReceipt = {
  transaction_hash: string;
  actual_fee: { amount: string; unit: string } | string;
  execution_resources?: {
    steps?: number;
    l1_gas?: number;
    l1_data_gas?: number;
    l2_gas?: number;
    data_availability?: { l1_gas: number; l1_data_gas: number };
  };
  events?: Array<{
    from_address: string;
    keys: string[];
    data: string[];
  }>;
  block_number?: number;
};

export async function getTxReceipt(
  txHash: string,
  signal?: AbortSignal,
): Promise<TxReceipt> {
  return rpc<TxReceipt>("starknet_getTransactionReceipt", [txHash], signal);
}
