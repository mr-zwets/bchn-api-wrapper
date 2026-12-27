import type { TokenData, Transaction, TransactionInput } from "../interfaces.js";
import type { TransactionWithPrevout } from "../rpcInterfaces/blockchain.js";

/** Block hash at a given height (v29.2.0+). */
export interface BlockHashByHeight {
  blockhash: string;
}

/** Adaptive Block Limit Algorithm state (activated May 2024). */
export interface AblaState {
  epsilon: number;
  beta: number;
  blocksize: number;
  blocksizelimit: number;
  nextblocksizelimit: number;
}

/**
 * Base block info fields shared across response types.
 * @note `previousblockhash` not present on genesis block (height 0).
 * @note `nextblockhash` not present on chain tip.
 */
interface BlockInfoBase {
  hash: string;
  confirmations: number;
  size: number;
  height: number;
  version: number;
  versionHex: string;
  merkleroot: string;
  time: number;
  mediantime: number;
  nonce: number;
  bits: string;
  difficulty: number;
  chainwork: string;
  nTx: number;
  previousblockhash: string;
  nextblockhash: string;
}

/** Block info with tx IDs only - works for any block. */
export interface BlockInfoNoTxDetails extends BlockInfoBase {
  tx: string[];
  ablastate?: AblaState;
}

/** Block info with tx IDs only - for blocks before ABLA activation (May 2024). */
export interface BlockInfoNoTxDetailsPreAbla extends BlockInfoBase {
  tx: string[];
}

/** Block info with tx IDs only - for blocks after ABLA activation (May 2024). */
export interface BlockInfoNoTxDetailsPostAbla extends BlockInfoBase {
  tx: string[];
  ablastate: AblaState;
}

/** Block info with full transaction objects - works for any block. */
export interface BlockInfoTxDetails extends BlockInfoBase {
  tx: TransactionWithPrevout[];
  ablastate?: AblaState;
}

/** Block info with full transaction objects - for blocks before ABLA activation (May 2024). */
export interface BlockInfoTxDetailsPreAbla extends BlockInfoBase {
  tx: TransactionWithPrevout[];
}

/** Block info with full transaction objects - for blocks after ABLA activation (May 2024). */
export interface BlockInfoTxDetailsPostAbla extends BlockInfoBase {
  tx: TransactionWithPrevout[];
  ablastate: AblaState;
}

/**
 * Base header info fields shared across response types.
 * @note `previousblockhash` not present on genesis block (height 0).
 * @note `nextblockhash` not present on chain tip.
 */
interface HeaderInfoBase {
  hash: string;
  confirmations: number;
  height: number;
  version: number;
  versionHex: string;
  merkleroot: string;
  time: number;
  mediantime: number;
  nonce: number;
  bits: string;
  difficulty: number;
  chainwork: string;
  nTx: number;
  previousblockhash: string;
  nextblockhash: string;
}

/** Block header info - works for any block. */
export interface HeaderInfo extends HeaderInfoBase {
  ablastate?: AblaState;
}

/** Block header info - for blocks before ABLA activation (May 2024). */
export interface HeaderInfoPreAbla extends HeaderInfoBase {}

/** Block header info - for blocks after ABLA activation (May 2024). */
export interface HeaderInfoPostAbla extends HeaderInfoBase {
  ablastate: AblaState;
}

/** Current blockchain state and synchronization status. */
export interface ChainInfo {
  chain: 'main' | 'test' | 'test4' | 'scale' | 'chip' | 'regtest';
  blocks: number;
  headers: number;
  bestblockhash: string;
  difficulty: number;
  mediantime: number;
  verificationprogress: number;
  initialblockdownload: boolean,
  chainwork: string;
  size_on_disk: number;
  pruned: boolean;
  upgrade_status: {
    name: string;
    mempool_activated: boolean;
    mempool_activation_mtp: number;
    /** null until the upgrade activates. */
    block_preactivation_height: number | null;
    block_preactivation_hash: string | null;
    block_postactivation_height: number | null;
    block_postactivation_hash: string | null;
    /** null when expiration is disabled with `-expire=0`. */
    software_expiration_time: number | null;
  };
  warnings: string;
}

/** UTXO set query result with bitmap for checked outpoints. */
export interface UtxosInfo {
  chaintipHash: string;
  chainHeight: number;
  utxos: {
    scriptPubKey: {
      /** Not present on outputs without a well-defined address, e.g. OP_RETURN. */
      addresses?: string[];
      type: string;
      hex: string;
      /** Not present on outputs without a well-defined address, e.g. OP_RETURN. */
      reqSigs?: number;
      asm: string;
    },
    value: number
    height: number
  }[]
  bitmap: string;
}

/** Mempool configuration and size statistics. */
export interface MempoolInfo {
  loaded: boolean;
  size: number;
  bytes: number;
  usage: number;
  maxmempool: number;
  mempoolminfee: number;
  minrelaytxfee: number;
  permitbaremultisig: boolean;
  maxdatacarriersize: number;
  total_fee: number;
}

/** Mempool contents indexed by txid with fee and dependency info. */
export interface MempoolContent {
  [txid: string]: {
    fees: {
      base: number;
      modified: number;
    },
    size: number;
    time: number;
    depends: string[];
    spentby: string[];
  }
}

/** Transaction with block hash (for confirmed transactions). */
export interface TxDetails extends Transaction {
  /** Only present on confirmed transactions. */
  blockhash?: string;
  hex: string;
}

/** Script fingerprint and pattern info for bytecode analysis (v29.0.0+). */
export interface ByteCodePattern {
  fingerprint: string;
  pattern: string;
  patternAsm: string;
  /** Data pushes of the script. */
  data: string[];
  /** Only present if the script could not be parsed. */
  error?: true;
}

/** Script with optional bytecode pattern metadata (v29.0.0+). */
export interface ScriptPubKeyWithPattern {
  asm: string;
  hex: string;
  type: string;
  address?: string;
  byteCodePattern?: ByteCodePattern;
}

/** Output script with optional bytecode pattern metadata (v29.0.0+). */
export interface OutputScriptPubKeyWithPattern {
  asm: string;
  hex: string;
  type: ScriptPubKeyWithPattern['type'];
  /** Not present on outputs without a well-defined address, e.g. OP_RETURN. */
  reqSigs?: number;
  /** Not present on outputs without a well-defined address, e.g. OP_RETURN. */
  addresses?: string[];
  byteCodePattern?: ByteCodePattern;
}

/** Transaction input with prevout and pattern info (v29.0.0+). */
export interface TransactionInputWithPattern extends Omit<TransactionInput, 'scriptSig'> {
  scriptSig: {
    asm: string;
    hex: string;
    byteCodePattern?: ByteCodePattern;
    /** Only present on P2SH inputs in getBlockWithPatterns, not when fetching a single transaction. */
    redeemScript?: {
      asm: string;
      hex: string;
      byteCodePattern: ByteCodePattern & { p2shType: 'p2sh20' | 'p2sh32' };
    };
  };
  prevout?: {
    generated: boolean;
    height: number;
    value: number;
    scriptPubKey: ScriptPubKeyWithPattern;
    tokenData?: TokenData;
  };
}

/** Transaction output with pattern-enabled scriptPubKey (v29.0.0+). */
export interface TransactionOutputWithPattern {
  value: number;
  n: number;
  scriptPubKey: OutputScriptPubKeyWithPattern;
  tokenData?: TokenData;
}

/** Transaction with bytecode patterns and optional fee (v29.0.0+). */
export interface TxDetailsWithPatterns {
  txid: string;
  hash: string;
  size: number;
  version: number;
  locktime: number;
  vin: TransactionInputWithPattern[];
  vout: TransactionOutputWithPattern[];
  /** Only present on confirmed transactions fetched by txid. */
  blockhash?: string;
  fee?: number;
  hex: string;
}

/** Block with pattern-enhanced transactions (v29.0.0+). */
export interface BlockInfoWithPatterns extends Omit<BlockInfoNoTxDetails, 'tx'> {
  tx: TxDetailsWithPatterns[];
}

/** Output spent by a transaction input. */
export interface SpentTxOut {
  value: number;
  scriptPubKey: {
    asm: string;
    hex: string;
    type: string;
    address?: string;
  };
  tokenData?: TokenData;
}

/** Spent output with bytecode pattern data. */
export interface SpentTxOutWithPattern extends Omit<SpentTxOut, 'scriptPubKey'> {
  scriptPubKey: ScriptPubKeyWithPattern;
}

/** Spent outputs of a block: one array per transaction, one entry per input. */
export type SpentTxOuts = SpentTxOut[][];

/** Spent outputs of a block with bytecode pattern data. */
export type SpentTxOutsWithPatterns = SpentTxOutWithPattern[][];
