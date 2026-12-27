/* --- Hidden Commands --- */
// Not listed by the node's `help`, mainly useful for testing on regtest

/** Sets the node's local time in unix seconds, 0 returns to system time (regtest only). */
export interface SetMockTime {
  method: 'setmocktime';
  params: [
    timestamp: number
  ];
  response: null;
}

/** Waits until all queued validation events (wallet, indexes, zmq) are processed. */
export interface SyncWithValidationInterfaceQueue {
  method: 'syncwithvalidationinterfacequeue';
  params: [];
  response: null;
}

/**
 * Waits for a specific block to become the tip. Returns the current tip, also on timeout.
 * @note `timeout` is in milliseconds, 0 waits forever. Keep it below the client's `timeoutMs`.
 */
export interface WaitForBlock {
  method: 'waitforblock';
  params: [
    blockhash: string,
    timeout?: number
  ];
  response: {
    hash: string;
    height: number;
  };
}

/**
 * Waits for the chain to reach a height. Returns the current tip, also on timeout.
 * @note `timeout` is in milliseconds, 0 waits forever. Keep it below the client's `timeoutMs`.
 */
export interface WaitForBlockHeight {
  method: 'waitforblockheight';
  params: [
    height: number,
    timeout?: number
  ];
  response: {
    hash: string;
    height: number;
  };
}

/**
 * Waits for the tip to change. Returns the current tip, also on timeout.
 * @note `timeout` is in milliseconds, 0 waits forever. Keep it below the client's `timeoutMs`.
 */
export interface WaitForNewBlock {
  method: 'waitfornewblock';
  params: [
    timeout?: number
  ];
  response: {
    hash: string;
    height: number;
  };
}
