import type { RestClientConfig, formatOptions, ResponseType } from "./interfaces/interfaces.js";
import type {
  BlockHashByHeight,
  BlockInfoNoTxDetails,
  BlockInfoTxDetails,
  BlockInfoWithPatterns,
  ChainInfo,
  HeaderInfo,
  MempoolContent,
  MempoolInfo,
  SpentTxOuts,
  SpentTxOutsWithPatterns,
  TxDetails,
  TxDetailsWithPatterns,
  UtxosInfo
} from "./interfaces/restInterfaces/interfaces.js";
import { BchnHttpError } from "./utils/errors.js";
import { validateTimeout, validateUrl } from "./utils/utils.js";

// The compile target has no ErrorOptions, so set the cause separately
function withCause(message: string | undefined, cause: unknown): Error {
  return Object.assign(new Error(message), { cause });
}

/** REST client for read-only BCHN blockchain access via the REST interface. */
export class BchnRestClient {
  private baseUrl: string;
  private timeoutMs: number;
  private logger: Console | null;

  constructor(config: RestClientConfig) {
    this.baseUrl = validateUrl(config.url).replace(/\/+$/, '');
    this.timeoutMs = validateTimeout(config.timeoutMs);
    this.logger = config.logger === undefined ? console : config.logger;
  }

  private async fetchFromNode<T, TFormat extends formatOptions>(
    endpoint: string,
    format: TFormat
  ): Promise<ResponseType<TFormat, T>> {
    try {
      const response = await fetch(`${this.baseUrl}/rest/${endpoint}`, {
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (!response.ok) {
        throw withCause(
          `Error fetching data from ${endpoint}: ${response.statusText}`,
          new BchnHttpError(response.status, response.statusText, await response.text())
        );
      }

      if (format === 'json') {
        return await response.json() as ResponseType<TFormat, T>;
      } else if (format === 'bin') {
        // Decoding as text would corrupt the bytes
        return new Uint8Array(await response.arrayBuffer()) as ResponseType<TFormat, T>;
      } else {
        // The node ends hex responses with a newline
        return (await response.text()).trim() as ResponseType<TFormat, T>;
      }
    } catch(error) {
      let errorMessage: string | undefined

      // Check if the error is due to timeout or other fetch-related issues
      if (typeof error === 'string') {
        errorMessage = error;
        this.logger?.error(error);
      } else if (error instanceof DOMException && error.name === 'TimeoutError') {
        // If error is an instance DOMException TimeoutError
        errorMessage = 'Request timed out';
        this.logger?.error(`Request to ${endpoint} timed out after ${this.timeoutMs} ms`);
      } else {
        this.logger?.error(`Unknown error occurred during request to ${endpoint}`);
        // Skip our own wrapper, so `cause` is the HTTP or network error itself
        const cause = (error as { cause?: unknown }).cause instanceof BchnHttpError ? (error as { cause?: unknown }).cause : error;
        throw withCause(`Unknown error: ${error}`, cause);
      }

      // Always rethrow the error after logging
      throw withCause(errorMessage, error);
    }
  }

  /** Returns transaction details by txid. */
  async getTransaction<TFormat extends formatOptions = 'json'>(
    txid: string, format:TFormat = 'json' as TFormat
  ) {
    return this.fetchFromNode<TxDetails, TFormat>(`tx/${txid}.${format}`, format);
  }

  // getBlock overload signatures
  // This is needed so the getBlock return type can depend on the 'includeTxDetails' boolean flag

  /** Returns block data. Use includeTxDetails=true for full transaction objects. */
  async getBlock<TFormat extends formatOptions = 'json'>(
    blockhash: string, includeTxDetails: true, format?:TFormat
  ): Promise<ResponseType<TFormat, BlockInfoTxDetails>>;

  async getBlock<TFormat extends formatOptions = 'json'>(
    blockhash: string, includeTxDetails: false, format?:TFormat
  ): Promise<ResponseType<TFormat, BlockInfoNoTxDetails>>;

  // getBlock Implementation
  async getBlock<TFormat extends formatOptions = 'json'>(
    blockhash: string, includeTxDetails: boolean, format:TFormat = 'json' as TFormat
  ): Promise<any> {
    const path = includeTxDetails ? 'block' : 'block/notxdetails';
    return this.fetchFromNode(`${path}/${blockhash}.${format}`, format);
  }

  /**
   * Returns the hash of the active-chain block at a height (v29.2.0+).
   * @note `bin` returns the hash in internal byte order, reversed compared to `json` and `hex`.
   */
  async getBlockHashByHeight<TFormat extends formatOptions = 'json'>(
    height: number, format:TFormat = 'json' as TFormat
  ) {
    return this.fetchFromNode<BlockHashByHeight, TFormat>(`blockhashbyheight/${height}.${format}`, format);
  }

  /** Returns block headers starting from a specific block hash. */
  async getBlockHeaders<TFormat extends formatOptions = 'json'>(
    count: number, blockhash: string, format:TFormat = 'json' as TFormat
  ) {
    return this.fetchFromNode<HeaderInfo[], TFormat>(`headers/${count}/${blockhash}.${format}`, format);
  }

  /** Returns current chain state (network, sync progress, best block). */
  async getChainInfo() {
    return this.fetchFromNode<ChainInfo, 'json'>('chaininfo.json', 'json');
  }

  /** Queries UTXO set for specific outpoints. Outpoints format: "txid-vout". */
  async getUTXOs<TFormat extends formatOptions = 'json'>(
    checkmempool: boolean, outpoints: string[], format:TFormat = 'json' as TFormat
  ) {
    const path = (checkmempool ? 'checkmempool/' : '') + outpoints.join('/');
    const endpoint = `getutxos/${path}.${format}`;
    return this.fetchFromNode<UtxosInfo, TFormat>(endpoint, format);
  }

  /** Returns mempool statistics (size, bytes, fee rates). */
  async getMempoolInfo() {
    return this.fetchFromNode<MempoolInfo, 'json'>('mempool/info.json', 'json');
  }

  /** Returns all transactions currently in the mempool. */
  async getMempoolContents() {
    return this.fetchFromNode<MempoolContent, 'json'>('mempool/contents.json', 'json');
  }

  /** Returns block with bytecode pattern data (v29.0.0+). */
  async getBlockWithPatterns(blockhash: string) {
    return this.fetchFromNode<BlockInfoWithPatterns, 'json'>(`block/withpatterns/${blockhash}.json`, 'json');
  }

  /** Returns the outputs spent by each transaction in a block, in block order (empty for the coinbase). */
  async getSpentTxOuts<TFormat extends formatOptions = 'json'>(
    blockhash: string, format:TFormat = 'json' as TFormat
  ) {
    return this.fetchFromNode<SpentTxOuts, TFormat>(`spenttxouts/${blockhash}.${format}`, format);
  }

  /** Returns the outputs spent by each transaction in a block with bytecode pattern data. */
  async getSpentTxOutsWithPatterns(blockhash: string) {
    return this.fetchFromNode<SpentTxOutsWithPatterns, 'json'>(`spenttxouts/withpatterns/${blockhash}.json`, 'json');
  }

  /** Returns transaction with bytecode pattern data (v29.0.0+). */
  async getTransactionWithPatterns(txid: string) {
    return this.fetchFromNode<TxDetailsWithPatterns, 'json'>(`tx/withpatterns/${txid}.json`, 'json');
  }
}
