/* --- Blockchain Commands --- */
// progress 33/33

import type { TokenData, Transaction, TransactionInput } from "../interfaces.js";

/** Finalize a block by hash (Avalanche post-consensus). */
export interface FinalizeBlock {
  method: 'finalizeblock';
  params: [
    blockhash: string
  ];
  response: null;
}

/** Returns the hash of the best (tip) block in the most-work chain. */
export interface GetBestBlockHash {
  method: 'getbestblockhash';
  params: [];
  response: string;
}

interface GetBlockBase {
  method: 'getblock';
  params: [
    blockhash: string,
    verbosity?: number | boolean,
    patterns?: boolean
  ];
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
 * Base block response fields shared across verbosity levels.
 * @note `previousblockhash` not present on genesis block (height 0).
 * @note `nextblockhash` not present on chain tip.
 */
interface BlockResponseBase {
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

/** Verbosity 0: Returns hex-encoded block data. */
export interface GetBlockVerbosity0 extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 0 | false
  ];
  response: string
}

/** Verbosity 1 response: block with tx IDs as string array. */
interface BlockResponseVerbosity1 extends BlockResponseBase {
  tx: string[];
}

/** Verbosity 1: Block with tx IDs - works for any block. */
export interface GetBlockVerbosity1 extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity?: 1 | true
  ];
  response: BlockResponseVerbosity1 & { ablastate?: AblaState };
}

/** Verbosity 1: Block with tx IDs - for blocks before ABLA activation (May 2024). */
export interface GetBlockVerbosity1PreAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity?: 1 | true
  ];
  response: BlockResponseVerbosity1;
}

/** Verbosity 1: Block with tx IDs - for blocks after ABLA activation (May 2024). */
export interface GetBlockVerbosity1PostAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity?: 1 | true
  ];
  response: BlockResponseVerbosity1 & { ablastate: AblaState };
}

/** Verbosity 2 response: block with full tx objects, fee is not present on the coinbase. */
interface BlockResponseVerbosity2 extends BlockResponseBase {
  tx: (Transaction & { fee?: number; hex: string })[];
}

/** Verbosity 2: Block with full tx objects - works for any block. */
export interface GetBlockVerbosity2 extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 2
  ];
  response: BlockResponseVerbosity2 & { ablastate?: AblaState };
}

/** Verbosity 2: Block with full tx objects - for blocks before ABLA activation (May 2024). */
export interface GetBlockVerbosity2PreAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 2
  ];
  response: BlockResponseVerbosity2;
}

/** Verbosity 2: Block with full tx objects - for blocks after ABLA activation (May 2024). */
export interface GetBlockVerbosity2PostAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 2
  ];
  response: BlockResponseVerbosity2 & { ablastate: AblaState };
}

/** Transaction input extended with previous output data. */
export interface TransactionInputWithPrevout extends TransactionInput {
  prevout?: {
    generated: boolean;
    height: number;
    value: number;
    scriptPubKey: {
      asm: string;
      hex: string;
      type: 'nonstandard' | 'pubkey' | 'pubkeyhash' | 'scripthash' | 'multisig' | 'nulldata' | 'script';
      address?: string;
    };
    tokenData?: TokenData;
  };
}

/** Transaction with prevout data on inputs (used by verbosity 3). */
export interface TransactionWithPrevout extends Omit<Transaction, 'vin'> {
  vin: TransactionInputWithPrevout[];  // Use the extended input type with `prevout`
  /** Not present on coinbase transactions. */
  fee?: number;
  hex: string;
}

/** Verbosity 3 response: full transaction details with prevout. */
interface BlockResponseVerbosity3 extends BlockResponseBase {
  tx: TransactionWithPrevout[];
}

/** Verbosity 3: Block with full tx objects including prevout - works for any block. */
export interface GetBlockVerbosity3 extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 3
  ];
  response: BlockResponseVerbosity3 & { ablastate?: AblaState };
}

/** Verbosity 3: Block with full tx objects including prevout - for blocks before ABLA activation (May 2024). */
export interface GetBlockVerbosity3PreAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 3
  ];
  response: BlockResponseVerbosity3;
}

/** Verbosity 3: Block with full tx objects including prevout - for blocks after ABLA activation (May 2024). */
export interface GetBlockVerbosity3PostAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 3
  ];
  response: BlockResponseVerbosity3 & { ablastate: AblaState };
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
  type: 'nonstandard' | 'pubkey' | 'pubkeyhash' | 'scripthash' | 'multisig' | 'nulldata' | 'script';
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
    /** Only present on P2SH inputs. */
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

/** Transaction with bytecode patterns (v29.0.0+). */
export interface TransactionWithPattern {
  txid: string;
  hash: string;
  size: number;
  version: number;
  locktime: number;
  vin: TransactionInputWithPattern[];
  vout: TransactionOutputWithPattern[];
  fee?: number;
  hex: string;
}

/** Response with `patterns: true`: includes byteCodePattern (v29.0.0+). Verbosity 4 alone does not return patterns, despite the node's help text. */
interface BlockResponseVerbosity4 extends BlockResponseBase {
  tx: TransactionWithPattern[];
}

/** Block with bytecode patterns, needs `patterns: true` (v29.0.0+) - works for any block. */
export interface GetBlockVerbosity4 extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 3 | 4,
    patterns: true
  ];
  response: BlockResponseVerbosity4 & { ablastate?: AblaState };
}

/** Block with bytecode patterns, needs `patterns: true` (v29.0.0+) - for blocks before ABLA activation (May 2024). */
export interface GetBlockVerbosity4PreAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 3 | 4,
    patterns: true
  ];
  response: BlockResponseVerbosity4;
}

/** Block with bytecode patterns, needs `patterns: true` (v29.0.0+) - for blocks after ABLA activation (May 2024). */
export interface GetBlockVerbosity4PostAbla extends GetBlockBase {
  params: [
    blockhash: string,
    verbosity: 3 | 4,
    patterns: true
  ];
  response: BlockResponseVerbosity4 & { ablastate: AblaState };
}

/** Returns blockchain state, sync progress, and upcoming upgrade info. */
export interface GetBlockchainInfo {
  method: 'getblockchaininfo';
  params: [];
  response: {
    chain: 'main' | 'test' | 'test4' | 'scale' | 'chip' | 'regtest';
    blocks: number;
    headers: number;
    bestblockhash: string;
    difficulty: number;
    mediantime: number;
    verificationprogress: number;
    initialblockdownload: boolean;
    chainwork: string;
    size_on_disk: number;
    pruned: boolean;
    /** Only present when pruned. */
    pruneheight?: number;
    automatic_pruning?: boolean;
    prune_target_size?: number;
    warnings: string;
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
  }
}

/** Returns the current block height. */
export interface GetBlockCount {
  method: 'getblockcount';
  params: [];
  response: number;
}

/** Returns block hash at given height. */
export interface GetBlockHash {
  method: 'getblockhash';
  params: [
    height: number
  ];
  response: string;
}

export interface GetBlockHeaderBase {
  method: 'getblockheader';
  params: [
    hash_or_height: string| number,
    verbosity?: boolean
  ];
}

/** Verbosity 0: Returns hex-encoded block header. */
export interface GetBlockHeaderVerbosity0 extends GetBlockHeaderBase {
  params: [
    hash_or_height: string| number,
    verbosity: false
  ];
  response: string;
}

/**
 * Base header response fields.
 * @note `previousblockhash` not present on genesis block (height 0).
 * @note `nextblockhash` not present on chain tip.
 */
interface HeaderResponseBase {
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

/** Verbosity 1: Parsed header object - works for any block. */
export interface GetBlockHeaderVerbosity1 extends GetBlockHeaderBase {
  params: [
    hash_or_height: string| number,
    verbosity?: true
  ];
  response: HeaderResponseBase & { ablastate?: AblaState };
}

/** Verbosity 1: Parsed header object - for blocks before ABLA activation (May 2024). */
export interface GetBlockHeaderVerbosity1PreAbla extends GetBlockHeaderBase {
  params: [
    hash_or_height: string| number,
    verbosity?: true
  ];
  response: HeaderResponseBase;
}

/** Verbosity 1: Parsed header object - for blocks after ABLA activation (May 2024). */
export interface GetBlockHeaderVerbosity1PostAbla extends GetBlockHeaderBase {
  params: [
    hash_or_height: string| number,
    verbosity?: true
  ];
  response: HeaderResponseBase & { ablastate: AblaState };
}

/** Returns fee/size statistics for a block. */
export interface GetBlockStats {
  method: 'getblockstats';
  params: [
    hash_or_height: string| number
  ];
  response: {
    avgfee: number;
    avgfeerate: number;
    avgtxsize: number;
    blockhash: string;
    /** The 10th, 25th, 50th, 75th and 90th percentile feerates. */
    feerate_percentiles: [number, number, number, number, number];
    height: number;
    ins: number;
    maxfee: number;
    maxfeerate: number;
    maxtxsize: number;
    medianfee: number;
    mediantime: number;
    mediantxsize: number;
    minfee: number;
    minfeerate: number;
    mintxsize: number;
    outs: number;
    subsidy: number;
    time: number;
    total_out: number;
    total_size: number;
    totalfee: number;
    txs: number;
    utxo_increase: number;
    utxo_size_inc: number;
  }
}

/** Returns only the selected statistics for a block. */
export interface GetBlockStatsSelected {
  method: 'getblockstats';
  params: [
    hash_or_height: string | number,
    stats: (keyof GetBlockStats['response'])[]
  ];
  response: Partial<GetBlockStats['response']>;
}

/** Returns all known chain tips including forks. */
export interface GetChainTips {
  method: 'getchaintips';
  params: [];
  response: {
    height: number
    hash: string
    branchlen:number
    status: 'active' | 'invalid' | 'parked' | 'headers-only' | 'valid-headers' | 'valid-fork'
  }[]
}

/** Returns transaction statistics over a block window. */
export interface GetChainTxStats {
  method: 'getchaintxstats';
  params: [
    nblocks?: number,
    blockhash?: string
  ];
  response: {
    time: number;
    txcount: number;
    window_final_block_hash: string;
    /** v29.1.0+ */
    window_final_block_height: number;
    window_block_count: number;
    /** Not present when window_block_count is 0. */
    window_tx_count?: number;
    /** Not present when window_block_count is 0. */
    window_interval?: number;
    /** Not present when window_interval is 0 or not present. */
    txrate?: number;
  }
}

/** Returns current network difficulty. */
export interface GetDifficulty {
  method: 'getdifficulty';
  params: [];
  response: number;
}

interface GetDsProofBase {
  method: 'getdsproof';
  params: [
    dspid_or_txid_or_outpoint: string | { txid: string; vout: number },
    verbosity?: number | boolean,
    recursive?: boolean
  ];
}

/** Verbosity 0: Double-spend proof as hex. */
export interface GetDsProofVerbosity0 extends GetDsProofBase {
  params: [
    dspid_or_txid_or_outpoint: string | { txid: string; vout: number },
    verbosity: 0 | false,
    recursive?: boolean
  ];
  response: {
    hex: string;
    txid: string | null;
    path?: string[];  // Optional for recursive = true
  } | null; // null when there is no proof
}

/** Verbosity 1: Double-spend proof with descendants. */
export interface GetDsProofVerbosity1 extends GetDsProofBase {
  params: [
    dspid_or_txid_or_outpoint: string | { txid: string; vout: number },
    verbosity: 1,
    recursive?: boolean
  ];
  response: {
    hex: string;
    txid: string | null;
    path?: string[];  // Optional for recursive = true
    descendants?: string[]
  } | null; // null when there is no proof
}

/** Verbosity 2: Double-spend proof with parsed outpoint. */
export interface GetDsProofVerbosity2 extends GetDsProofBase {
  params: [
    dspid_or_txid_or_outpoint: string | { txid: string; vout: number },
    verbosity?: 2 | true,
    recursive?: boolean
  ];
  response: {
    dspid: string;
    txid: string | null;
    outpoint: {
      txid: string;
      vout: number;
    };
    descendants?: string[];
    path?: string[];  // Optional for recursive = true
  } | null; // null when there is no proof
}

/** Double-spend proof spender data. */
interface Spender {
  txversion: number,
  sequence: number,
  locktime: number,
  hashprevoutputs: string,
  hashsequence: string,
  hashoutputs: string,
  pushdata: {
    asm: string,
    hex: string
  }
}

/** Verbosity 3: Double-spend proof with full spender details. */
export interface GetDsProofVerbosity3 extends GetDsProofBase {
  params: [
    dspid_or_txid_or_outpoint: string | { txid: string; vout: number },
    verbosity: 3,
    recursive?: boolean
  ];
  response: {
    dspid: string;
    txid: string | null;
    outpoint: {
      txid: string;
      vout: number;
    };
    spenders: Spender[];
    descendants?: string[];
    path?: string[];  // Optional for recursive = true
  } | null; // null when there is no proof
}

export interface GetDsProofListBase {
  method: 'getdsprooflist';
  params: [
    verbosity?: number | boolean,
    include_orphans?: boolean
  ];
}

/** Verbosity 0: List of double-spend proof IDs. */
export interface GetDsProofListVerbosity0 extends GetDsProofListBase {
  params: [
    verbosity?: 0 | false,
    include_orphans?: boolean
  ];
  response: string[]
}

/** Verbosity 1: List of double-spend proofs as hex with txid. */
export interface GetDsProofListVerbosity1 extends GetDsProofListBase {
  params: [
    verbosity: 1,
    include_orphans?: boolean
  ];
  response: {
    hex: string;
    txid: string | null;
  }[]
}

/** Verbosity 2: List of double-spend proofs with parsed outpoints. */
export interface GetDsProofListVerbosity2 extends GetDsProofListBase {
  params: [
    verbosity: 2 | true,
    include_orphans?: boolean
  ];
  response: {
    dspid: string;
    txid: string | null;
    outpoint: {
      txid: string;
      vout: number;
    };
  }[]
}

/** Verbosity 3: List of double-spend proofs with full spender details. */
export interface GetDsProofListVerbosity3 extends GetDsProofListBase {
  params: [
    verbosity: 3,
    include_orphans?: boolean
  ];
  response: {
    dspid: string;
    txid: string | null;
    outpoint: {
      txid: string;
      vout: number;
    };
    spenders: Spender[]
  }[]
}

/** Returns double-spend proof score for a transaction. */
export interface GetDsProofScore {
  method: 'getdsproofscore';
  params: [
    txid: string
  ];
  response: number;
}

/** Returns the hash of the last finalized block. */
export interface GetFinalizedBlockHash {
  method: 'getfinalizedblockhash';
  params: [];
  /** Empty string when no block is finalized yet. */
  response: string;
}

interface GetMempoolAncestorsBase {
  method: 'getmempoolancestors';
  params: [
    txid: string,
    verbose?: boolean
  ];
}

/** Verbosity 0: Returns ancestor txids as array. */
export interface GetMempoolAncestorsVerbosity0 extends GetMempoolAncestorsBase {
  params: [
    txid: string,
    verbose?: false
  ];
  response: string[];
}

/** Verbosity 1: Returns ancestor txids with detailed mempool info. */
export interface GetMempoolAncestorsVerbosity1 extends GetMempoolAncestorsBase {
  params: [
    txid: string,
    verbose: true
  ];
  response: {
    [transactionid: string]: {
      size: number;
      time: number;
      fees: {
        base: number;
        modified: number;
      };
      depends: string[];
      spentby: string[];
    };
  };
}

interface GetMempoolDescendantsBase {
  method: 'getmempooldescendants';
  params: [
    txid: string,
    verbose?: boolean
  ];
}

/** Verbosity 0: Returns descendant txids as array. */
export interface GetMempoolDescendantsVerbosity0 extends GetMempoolDescendantsBase {
  params: [
    txid: string,
    verbose?: false
  ];
  response: string[];
}

/** Verbosity 1: Returns descendant txids with detailed mempool info. */
export interface GetMempoolDescendantsVerbosity1 extends GetMempoolDescendantsBase {
  params: [
    txid: string,
    verbose: true
  ];
  response: {
    [transactionid: string]: {
      size: number;
      time: number;
      fees: {
        base: number;
        modified: number;
      };
      depends: string[];
      spentby: string[];
    };
  };
}

/** Returns mempool entry for a specific transaction. */
export interface GetMempoolEntry {
  method: 'getmempoolentry';
  params: [
    txid: string
  ];
  response: {
    size: number;
    time: number;
    fees: {
      base: number;
      modified: number;
    };
    depends: string[];
    spentby: string[];
  };
}

/** Returns mempool statistics and configuration. */
export interface GetMempoolInfo {
  method: 'getmempoolinfo';
  params: [];
  response: {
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
}

interface GetRawMempoolBase {
  method: 'getrawmempool';
  params: [
    verbose?: boolean
  ];
}

/** Verbosity 0: Returns all mempool txids as array. */
export interface GetRawMempoolVerbosity0 extends GetRawMempoolBase {
  params: [
    verbose?: false
  ];
  response: string[];
}

/** Verbosity 1: Returns all mempool txids with detailed info. */
export interface GetRawMempoolVerbosity1 extends GetRawMempoolBase {
  params: [
    verbose: true
  ];
  response: {
    [transactionid: string]: {
      size: number;
      time: number;
      fees: {
        base: number;
        modified: number;
      };
      depends: string[];
      spentby: string[];
    };
  };
}

/** Returns details about an unspent transaction output. */
export interface GetTxOut {
  method: 'gettxout';
  params: [
    txid: string,
    vout: number,
    include_mempool?: boolean,
    /** Adds byteCodePattern (v29.1.0+). */
    patterns?: boolean
  ];
  response: {
    bestblock: string;
    confirmations: number
    value: number;
    scriptPubKey: {
      asm: string;
      hex: string;
      type: string;
      reqSigs?: number;
      addresses?: string[];
      /** Only present with `patterns: true`. */
      byteCodePattern?: ByteCodePattern;
    }
    tokenData?: TokenData;
    coinbase: boolean;
  } | null; // null when the output is spent or unknown (with include_mempool, also when spent in the mempool)
}

/** Returns a merkle proof that transaction(s) are in a block. */
export interface GetTxOutProof {
  method: 'gettxoutproof';
  params: [
    txids: string[],
    blockhash?: string
  ];
  response: string;
}

/** Returns UTXO set statistics. */
export interface GetTxOutSetInfo {
  method: 'gettxoutsetinfo';
  params: [
    hash_type?: 'hash_serialized_3'
  ];
  response: {
    height: number;
    bestblock: string;
    transactions: number;
    txouts: number;
    bogosize: number;
    hash_serialized_3: string;
    disk_size: number;
    total_amount: number;
  }
}

/** Statistics shared by the other hash types of gettxoutsetinfo. */
interface TxOutSetInfoBase {
  height: number;
  bestblock: string;
  txouts: number;
  bogosize: number;
  total_amount: number;
  /** Not present when coinstatsindex is used. */
  transactions?: number;
  /** Not present when coinstatsindex is used. */
  disk_size?: number;
  /** Only present when coinstatsindex is used. */
  total_unspendable_amount?: number;
  /** Only present when coinstatsindex is used. */
  block_info?: {
    prevout_spent: number;
    coinbase: number;
    new_outputs_ex_coinbase: number;
    unspendable: number;
    unspendables: {
      genesis_block: number;
      bip30: number;
      scripts: number;
      unclaimed_rewards: number;
    };
  };
}

interface GetTxOutSetInfoOtherBase<HashType extends string> {
  method: 'gettxoutsetinfo';
  params: [
    hash_type: HashType,
    /** Only available with coinstatsindex. */
    hash_or_height?: string | number,
    use_index?: boolean
  ];
}

/** Returns UTXO set statistics without a hash (fastest). */
export interface GetTxOutSetInfoNone extends GetTxOutSetInfoOtherBase<'none'> {
  response: TxOutSetInfoBase;
}

/** Returns UTXO set statistics with the EC MultiSet hash. */
export interface GetTxOutSetInfoEcmh extends GetTxOutSetInfoOtherBase<'ecmh'> {
  response: TxOutSetInfoBase & { ecmh: string; ecmh_pubkey: string };
}

/** Returns UTXO set statistics with the MuHash hash. */
export interface GetTxOutSetInfoMuhash extends GetTxOutSetInfoOtherBase<'muhash_testing'> {
  response: TxOutSetInfoBase & { muhash_testing: string };
}

/** Permanently marks a block as invalid (cannot be part of best chain). */
export interface InvalidateBlock {
  method: 'invalidateblock';
  params: [
    blockhash: string
  ];
  response: null;
}

/** Marks a block as parked (temporarily invalid). */
export interface ParkBlock {
  method: 'parkblock';
  params: [
    blockhash: string
  ];
  response: null;
}

/** Treats a block as if it were received before others with same work. */
export interface PreciousBlock {
  method: 'preciousblock';
  params: [
    blockhash: string
  ];
  response: null;
}

/** Prunes blockchain up to specified height. Returns height of last pruned block. */
export interface PruneBlockchain {
  method: 'pruneblockchain';
  params: [
    height: number
  ];
  response: number;
}

/** Removes invalidity status from a block and its descendants. */
export interface ReconsiderBlock {
  method: 'reconsiderblock';
  params: [
    blockhash: string
  ];
  response: null;
}

/** Saves mempool to disk. */
export interface SaveMempool {
  method: 'savemempool';
  params: [];
  /** Path of the saved file (v29.2.0+, `null` on older nodes). */
  response: { filename: string };
}

/** Scans UTXO set for outputs matching descriptors. */
export interface ScanTxOutSet {
  method: 'scantxoutset';
  params: [
    action: 'start' | 'abort' | 'status',
    scanobjects?: Array<string | {
      desc: string;
      range?: number;
    }>
  ];
  response: {
    success: boolean;
    searched_items: number;
    /** Chain tip height the scan was done against (v29.2.0+). */
    height: number;
    /** Chain tip hash the scan was done against (v29.2.0+). */
    bestblock: string;
    unspents: Array<{
      txid: string;
      vout: number;
      scriptPubKey: string;
      amount: number;
      /** v29.2.0+ */
      coinbase: boolean;
      height: number;
      /** v29.2.0+ */
      blockhash: string;
      /** v29.2.0+ */
      confirmations: number;
      tokenData?: TokenData;
    }>;
    total_amount: number;
    token_total_amounts?: {
      [category: string]: string;
    };
  } | boolean; // boolean for 'abort', see ScanTxOutSetStatus for 'status'
}

/** Returns the progress of a running UTXO set scan, null if there is none. */
export interface ScanTxOutSetStatus {
  method: 'scantxoutset';
  params: [
    action: 'status'
  ];
  response: {
    progress: number;
  } | null;
}

/** Removes parked status from a block and its descendants. */
export interface UnparkBlock {
  method: 'unparkblock';
  params: [
    blockhash: string
  ];
  response: null;
}

/** Verifies blockchain database. */
export interface VerifyChain {
  method: 'verifychain';
  params: [
    checklevel?: number,
    nblocks?: number
  ];
  response: boolean;
}

/** Verifies a merkle proof and returns the txids it commits to. */
export interface VerifyTxOutProof {
  method: 'verifytxoutproof';
  params: [
    proof: string
  ];
  response: string[];
}