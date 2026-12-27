/** The node rejected the RPC call, `code` is the JSON-RPC error code (e.g. -26 for a rejected transaction). */
export class BchnRpcError extends Error {
  readonly code: number;
  readonly method: string;

  constructor({ code, message, method }: { code: number, message: string, method: string }) {
    super(message);
    this.name = 'BchnRpcError';
    this.code = code;
    this.method = method;
  }
}

/** HTTP error without a JSON-RPC error in the body, e.g. 401 for wrong credentials. */
export class BchnHttpError extends Error {
  readonly status: number;

  constructor(status: number, statusText: string) {
    super(`HTTP ${status} ${statusText}`.trim());
    this.name = 'BchnHttpError';
    this.status = status;
  }
}

/** The node could not be reached or did not answer properly, `cause` is the error of the last attempt. */
export class RetryLimitExceededError extends Error {
  readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'RetryLimitExceededError';
    this.cause = cause;
  }
}
