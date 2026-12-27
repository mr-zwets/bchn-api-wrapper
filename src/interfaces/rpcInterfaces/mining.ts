/* --- Mining Commands --- */
// progress 9/9

/** Options for requesting a block template. */
interface BlockTemplateRequest {
  mode?: 'template';
  capabilities?: ('longpoll' | 'coinbasetxn' | 'coinbasevalue' | 'proposal' | 'serverlist' | 'workid')[];
  longpollid?: string;
  checkvalidity?: boolean;
  ignorecache?: boolean;
}

/** Checks a proposed block, given as hex. */
interface BlockProposalRequest {
  mode: 'proposal';
  data: string;
}

/** Returns a block template for mining. */
export interface GetBlockTemplate {
  method: 'getblocktemplate';
  params: [
    template_request?: BlockTemplateRequest
  ];
  response: {
    capabilities: string[];
    version: number;
    previousblockhash: string;
    transactions: {
      data: string;
      txid: string;
      hash: string;
      fee: number;
      sigops: number;
    }[];
    coinbaseaux: {
      flags: string;
    };
    coinbasevalue: number;
    longpollid: string;
    target: string;
    mintime: number;
    mutable: string[];
    noncerange: string;
    sigoplimit: number;
    sizelimit: number;
    curtime: number;
    bits: string;
    height: number;
  }
}

/** Returns a lightweight block template (for mining pools). */
export interface GetBlockTemplateLight {
  method: 'getblocktemplatelight';
  params: [
    template_request?: BlockTemplateRequest,
    additional_txs?: string[]
  ];
  response: {
    capabilities: string[];
    version: number;
    previousblockhash: string;
    job_id: string;
    merkle: string[];
    coinbaseaux: {
      flags: string;
    };
    coinbasevalue: number;
    longpollid: string;
    target: string;
    mintime: number;
    mutable: string[];
    noncerange: string;
    sigoplimit: number;
    sizelimit: number;
    curtime: number;
    bits: string;
    height: number;
  };
}

/** Validates a proposed block without submitting it. */
export interface GetBlockTemplateProposal {
  method: 'getblocktemplate' | 'getblocktemplatelight';
  params: [
    template_request: BlockProposalRequest
  ];
  /** null when the block is valid, otherwise the reject reason. */
  response: string | null;
}

/** Returns mining-related information. */
export interface GetMiningInfo {
  method: 'getmininginfo';
  params: [];
  response: {
    blocks: number;
    currentblocksize: number;
    currentblocktx: number;
    difficulty: number;
    networkhashps: number;
    miningblocksizelimit: number;
    pooledtx: number;
    chain: string;
    warnings: string;
  }
}

/** Returns estimated network hash rate. */
export interface GetNetworkHashps {
  method: 'getnetworkhashps';
  params: [
    nblocks?: number,
    height?: number
  ];
  response: number
}

/** Modifies a mempool transaction's priority. */
export interface PrioritiseTransaction {
  method: 'prioritisetransaction';
  params: [
    txid: string,
    /** Must be 0 or undefined. */
    dummy: 0 | undefined,
    /** Fee to add in satoshis, can be negative. */
    fee_delta: number
  ];
  response: true
}

/** Submits a mined block to the network. */
export interface SubmitBlock {
  method: 'submitblock';
  params: [
    hexdata: string,
    dummy?: string
  ];
  /** null when accepted, otherwise the reject reason. */
  response: string | null;
}

/** Submits a lightweight block (for mining pools). */
export interface SubmitBlockLight {
  method: 'submitblocklight';
  params: [
    hexdata: string,
    job_id: string
  ];
  /** null when accepted, otherwise the reject reason. */
  response: string | null;
}

/** Submits a block header for validation. */
export interface SubmitHeader {
  method: 'submitheader';
  params: [
    hexdata: string
  ];
  response: null;
}

/** Validates a block template without mining. */
export interface ValidateBlockTemplate {
  method: 'validateblocktemplate';
  params: [
    hexdata: string
  ];
  response: true
}
