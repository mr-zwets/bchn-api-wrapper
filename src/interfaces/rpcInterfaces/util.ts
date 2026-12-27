/* --- Util Commands --- */
// progress 6/6

/** Creates a multisig address (without adding to wallet). */
export interface CreateMultisig {
  method: 'createmultisig';
  params: [
    nrequired: number,
    keys: string[]
  ];
  response: {
    address: string;
    redeemScript: string;
  };
}

/** Returns estimated fee rate in BCH/kB. */
export interface EstimateFee {
  method: 'estimatefee';
  params: [];
  response: number;
}

/** Returns the sync status of one or all indices running in the node. */
export interface GetIndexInfo {
  method: 'getindexinfo';
  params: [
    index_name?: string
  ];
  response: {
    [indexName: string]: {
      synced: boolean;
      best_block_height: number;
    };
  };
}

/** Signs a message with a private key (returns base64 signature). */
export interface SignMessageWithPrivKey {
  method: 'signmessagewithprivkey';
  params: [
    privkey: string,
    message: string
  ];
  response: string;
}

/** Validates a Bitcoin Cash address. */
export interface ValidateAddress {
  method: 'validateaddress';
  params: [string];
  response: {
    isvalid: true;
    address: string;
    scriptPubKey: string;
    isscript: boolean;
    istokenaware: boolean;
  } | {
    isvalid: false;
    address?: undefined;
    scriptPubKey?: undefined;
    isscript?: undefined;
    istokenaware?: undefined;
  };
}

/** Verifies a signed message. */
export interface VerifyMessage {
  method: 'verifymessage';
  params: [
    address:string,
    signature: string,
    message:string
  ];
  response: boolean;
}
