import type { RpcClientConfig, RpcRequest, RpcRequestOptions } from "./interfaces/interfaces.js";
import { getRandomId, validateAndConstructUrl, validateTimeout } from "./utils/utils.js";
import { BchnHttpError, BchnRpcError, RetryLimitExceededError } from "./utils/errors.js";

// RPC error code while the node is still starting up
const RPC_IN_WARMUP = -28

/** RPC client for full BCHN node interaction via JSON-RPC. */
export class BchnRpcClient {
  private config: RpcClientConfig
  private url: string
  private rpcUser: string
  private rpcPassword: string

  private maxRetries: number // number of retries before throwing an exception
  private retryDelayMs: number // delay between each retry
  private logger: typeof console | null // logger
  private timeoutMs: number // max timeout for each retry
  private signal: AbortSignal | undefined // aborts requests, set through withOptions

  constructor(config: RpcClientConfig){
    this.config = config
    this.url = validateAndConstructUrl(config)
    if(!config.rpcUser) throw new Error('Need to provide rpcUser in config')
    if(!config.rpcPassword) throw new Error('Need to provide rpcPassword in config')
    this.rpcUser = config.rpcUser;
    this.rpcPassword= config.rpcPassword;

    // optional config
    this.maxRetries = config.maxRetries ?? 0;
    this.retryDelayMs= config.retryDelayMs ?? 100;
    this.logger = config.logger === undefined ? console : config.logger;
    this.timeoutMs = validateTimeout(config.timeoutMs);
  }

  /**
   * Returns a client for the same node with a different timeout and/or an abort signal.
   * @example
   * await client.withOptions({ timeoutMs: 120_000 }).request<GenerateToAddress>("generatetoaddress", 500, address);
   */
  withOptions(options: RpcRequestOptions): BchnRpcClient {
    const client = new BchnRpcClient({ ...this.config, timeoutMs: options.timeoutMs ?? this.timeoutMs });
    client.signal = options.signal ?? this.signal;
    return client;
  }

  /**
   * Sends a typed RPC request to the BCHN node.
   * @throws {BchnRpcError} if the node returns an error, with the error `code`.
   * @throws {BchnHttpError} for other HTTP errors that are not retried, e.g. 401.
   * @throws {RetryLimitExceededError} if no attempt got a proper answer, with the last error as `cause`.
   * @example
   * const result = await client.request<GetBlockCount>("getblockcount");
   * const block = await client.request<GetBlockVerbosity1>("getblock", hash, 1);
   */
  async request<T extends RpcRequest>(
    endpoint: T['method'],
    ...params: T['params']
  ): Promise<T['response']> {
    const body = JSON.stringify({ jsonrpc: '2.0', method: endpoint, params, id: getRandomId() });

    for (let attempt = 0; ; attempt++) {
      try {
        return await this.send(endpoint, body) as T['response'];
      } catch (error) {
        // An abort by the caller is not a failure of the node
        this.signal?.throwIfAborted();

        const isTimeout = error instanceof DOMException && error.name === 'TimeoutError';
        const message = error instanceof Error ? error.message : String(error);
        this.logger?.error(isTimeout
          ? `Request timed out after ${this.timeoutMs} ms`
          : `Request failed with error: ${message}`
        );

        if (!isRetryable(error)) throw error;

        if (attempt >= this.maxRetries) {
          // Keep the error code accessible when the node is still warming up
          if (error instanceof BchnRpcError) throw error;
          throw new RetryLimitExceededError(`Request failed after ${attempt + 1} attempts: ${message}`, error);
        }

        this.logger?.warn(`Retrying request... (${attempt + 1}/${this.maxRetries})`);
        await this.waitBeforeRetry();
        this.signal?.throwIfAborted();
      }
    }
  }

  // Waits for the retry delay, or until the caller aborts
  private waitBeforeRetry(): Promise<void> {
    return new Promise(resolve => {
      const done = () => {
        clearTimeout(timer);
        this.signal?.removeEventListener('abort', done);
        resolve();
      };
      const timer = setTimeout(done, this.retryDelayMs);
      this.signal?.addEventListener('abort', done);
    });
  }

  // Sends a single request, without retries
  private async send(method: string, body: string): Promise<unknown> {
    const auth = Buffer.from(`${this.rpcUser}:${this.rpcPassword}`).toString('base64');
    const timeout = AbortSignal.timeout(this.timeoutMs);

    const response = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${auth}`
      },
      body,
      signal: this.signal ? AbortSignal.any([this.signal, timeout]) : timeout,
    });

    // The body can be empty or not JSON, e.g. for a 401 or a proxy error
    const text = await response.text();
    let result: any;
    try {
      result = JSON.parse(text);
    } catch {
      result = undefined;
    }

    // The node also uses HTTP 500 and 404 for RPC errors, so check the body before the status
    const rpcError = result?.error;
    if (typeof rpcError?.code === 'number') {
      throw new BchnRpcError({ code: rpcError.code, message: String(rpcError.message), method });
    }
    if (!response.ok) throw new BchnHttpError(response.status, response.statusText, text);
    if (rpcError || result?.result === undefined) throw new Error('Invalid JSON-RPC response');

    return result.result;
  }
}

// Only retry failures that can go away by themselves, not errors the node would return again
function isRetryable(error: unknown): boolean {
  if (error instanceof BchnRpcError) return error.code === RPC_IN_WARMUP;
  if (error instanceof BchnHttpError) return error.status >= 500;
  return true;
}
