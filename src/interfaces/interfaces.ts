/** Base RPC client authentication and connection settings. */
export interface BaseRpcClientConfig {
  rpcUser: string;
  rpcPassword: string;
  /**
   * Retries after a timeout, connection failure, HTTP 5xx or while the node is warming up (default 0).
   * Errors returned by the node are not retried.
   * @note A timed out call may still have been executed, so retrying e.g. `sendtoaddress` can pay twice.
   */
  maxRetries?: number;
  retryDelayMs?: number;
  /** Defaults to `console`, use `null` to disable logging. */
  logger?: typeof console | null;
  /**
   * Max time per attempt in milliseconds (default 5000).
   * @note Node.js' built-in fetch gives up after 5 minutes without a response, also with a higher timeout.
   */
  timeoutMs?: number;
}

/** Options for `BchnRpcClient.withOptions()`. */
export interface RpcRequestOptions {
  /**
   * Max time per attempt in milliseconds (default 5000).
   * @note Node.js' built-in fetch gives up after 5 minutes without a response, also with a higher timeout.
   */
  timeoutMs?: number;
  /** Aborts requests, including pending retries. */
  signal?: AbortSignal;
}

/** RPC client config using a full URL (e.g., "http://localhost:8332"). */
export interface RpcClientUrlConfig extends BaseRpcClientConfig {
  url: string;
}

/** RPC client config using separate host, port, and protocol. */
export interface RpcClientHostConfig extends BaseRpcClientConfig {
  protocol: 'http' | 'https';
  host: string;
  port: number;
}

/** RPC client configuration - either URL-based or host-based. */
export type RpcClientConfig = RpcClientUrlConfig | RpcClientHostConfig

/** Valid parameter types for RPC method calls. */
export type RPCParameter = string | number | boolean | undefined | object;
declare type RequestResponse = object | string | number | boolean | null | RequestResponse[];

/** Base interface for all RPC request types with method, params, and response. */
export interface RpcRequest {
  method: string;
  params: Array<RPCParameter>;
  response: RequestResponse;
}

/** REST client configuration. */
export interface RestClientConfig {
  url: string;
  /** Defaults to `console`, use `null` to disable logging. */
  logger?: typeof console | null;
  /**
   * Max time per attempt in milliseconds (default 5000).
   * @note Node.js' built-in fetch gives up after 5 minutes without a response, also with a higher timeout.
   */
  timeoutMs?: number;
}

/** REST endpoint response format options. */
export type formatOptions = 'bin' | 'hex' | 'json'

/** Conditional return type based on format: json returns a parsed object, hex a string, bin the raw bytes. */
export type ResponseType<TFormat extends formatOptions, TJson> =
  TFormat extends 'json' ? TJson :
  TFormat extends 'hex' ? string :
  TFormat extends 'bin' ? Uint8Array :
  never;

/** Base transaction structure used in both REST and RPC responses. */
export interface Transaction {
  txid: string;
  hash: string;
  size: number;
  version: number;
  locktime: number;
  vin: TransactionInput[];
  vout: TransactionOutput[];
}

/**
 * Transaction input referencing a previous output (UTXO).
 * @note The input of a coinbase transaction only has `coinbase` and `sequence`.
 */
export interface TransactionInput {
  /** Only present on the input of a coinbase transaction. */
  coinbase?: string;
  txid: string;
  vout: number;
  scriptSig: {
    asm: string;
    hex: string;
  };
  sequence: number;
}

/** Transaction output with value and locking script. */
export interface TransactionOutput {
  value: number;
  n: number;
  scriptPubKey: {
    asm: string;
    hex: string;
    /** Not present on outputs without a well-defined address, e.g. OP_RETURN. */
    reqSigs?: number;
    type: string;
    /** Not present on outputs without a well-defined address, e.g. OP_RETURN. */
    addresses?: string[];
  };
  /** Only present on outputs holding CashTokens. */
  tokenData?: TokenData;
}

/** CashTokens data attached to a UTXO (fungible amount and/or NFT). */
export interface TokenData {
  category : string;
  amount: string;
  nft?: {
    capability: 'none' | 'mutable' | 'minting';
    commitment: string;
  }
}

/** CashTokens data for a new output. */
export interface TokenDataInput {
  category: string;
  /** Use a string for amounts above 53 bits. */
  amount?: string | number;
  nft?: {
    capability?: 'none' | 'mutable' | 'minting';
    commitment?: string;
  }
}

/**
 * Outputs of a new transaction, keyed by address with the BCH amount as value.
 * Use the key `data` with a hex string (or an array, one push each) for an OP_RETURN output.
 */
export interface TransactionOutputsInput {
  [addressOrData: string]: number | string | string[] | {
    amount: number | string;
    tokenData?: TokenDataInput;
    /** Misspelling in the types up to v1.0.4. The node ignores it, which burns the tokens. */
    tokendata?: never;
  };
}
