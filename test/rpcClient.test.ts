import { http, HttpResponse } from 'msw';
import { server } from './setupTests.js';
import { BchnHttpError, BchnRpcClient, BchnRpcError, RetryLimitExceededError, type GetBestBlockHash, type GetBlockCount, type GetBlockHash, type RpcClientConfig } from '../src/index.js';

const localhostUrl = 'http://localhost:8332';
const testRpcUser = 'rpcUser';
const testRpcPassword = 'rpcPassword';

describe('BchnRpcClient should have the correct constructor arguments', () => {
  it('should create an instance with a valid URL', () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword
    }
    const client = new BchnRpcClient(config);
    expect(client).toBeInstanceOf(BchnRpcClient);
  });

  it('should create an instance from protocol, host and port', async () => {
    const config = {
      protocol: 'http',
      host: 'localhost',
      port: 8332,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword
    } as const
    const client = new BchnRpcClient(config);
    await expect(client.request<GetBlockCount>("getblockcount")).resolves.toEqual({});
  });

  it('should throw an error for an invalid URL', () => {
    const config = {
      url: 'invalid-url',
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword
    }
    expect(() => new BchnRpcClient(config)).toThrow('Invalid URL');
  });

  it('should throw an error if the URL is empty', () => {
    const config = {
      url: '',
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword
    }
    expect(() => new BchnRpcClient(config)).toThrow('URL is required');
  });

  it('should throw an error if the URL is missing', () => {
    const config = {
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword
    } as RpcClientConfig
    expect(() => new BchnRpcClient(config)).toThrow('Invalid configuration: Either provide the url or protocol/host/port');
  });

  it('should throw an error if rpcUser is missing', () => {
    const config = {
      url: localhostUrl,
      rpcPassword: testRpcPassword
    } as RpcClientConfig
    expect(() => new BchnRpcClient(config)).toThrow('Need to provide rpcUser in config');
  });

  it('should throw an error if rpcPassword is missing', () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser
    } as RpcClientConfig
    expect(() => new BchnRpcClient(config)).toThrow('Need to provide rpcPassword in config');
  });
});

describe('BchnRpcClient Timeout and Retry Handling', () => {
  it('should throw a timeout error if the request exceeds the timeout limit', async () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword,
      timeoutMs: 1000,
    }
    const rpcClient = new BchnRpcClient(config);

    await expect(rpcClient.request("getbestblockhash")).rejects.toThrow('Request failed after 1 attempts: The operation was aborted due to timeout');
  });

  it('should not return a timeout error if the request completes in time', async () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword,
      timeoutMs: 1000,
    }
    const rpcClient = new BchnRpcClient(config);

    await expect(rpcClient.request<GetBlockCount>("getblockcount")).resolves.toEqual({});
  });

  it('should return an RetryLimitExceededError if all retries fail', async () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword,
      maxRetries: 3,
      timeoutMs: 1000,
    }
    const rpcClient = new BchnRpcClient(config);
    await expect(rpcClient.request<GetBestBlockHash>("getbestblockhash")).rejects.toThrow("Request failed after 4 attempts: The operation was aborted due to timeout");
  });
});

describe('BchnRpcClient Handling of Parameters', () => {
  it('should error with incorrect number of params', async () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword,
    }
    const rpcClient = new BchnRpcClient(config);
    await expect(rpcClient.request("getblockhash")).rejects.toThrow("Invalid Request");
  })

  it('should not error with correct number of params', async () => {
    const config = {
      url: localhostUrl,
      rpcUser: testRpcUser,
      rpcPassword: testRpcPassword,
    }
    const rpcClient = new BchnRpcClient(config);
    await expect(rpcClient.request<GetBlockHash>("getblockhash", 5)).resolves.toEqual({});
  })
})

describe('BchnRpcClient error handling', () => {
  const config = {
    url: localhostUrl,
    rpcUser: testRpcUser,
    rpcPassword: testRpcPassword,
    maxRetries: 2,
    retryDelayMs: 1,
    logger: null,
  }

  // Answers every request with the same response and counts the requests
  function mockResponse(createResponse: () => Response) {
    const counter = { requests: 0 };
    server.use(http.post(localhostUrl, () => {
      counter.requests++;
      return createResponse();
    }));
    return counter;
  }

  const rpcErrorResponse = (code: number, message: string) => () =>
    HttpResponse.json({ result: null, error: { code, message }, id: 1 }, { status: 500 });

  it('should throw a BchnRpcError with the code, without retrying', async () => {
    const counter = mockResponse(rpcErrorResponse(-26, 'non-BIP68-final'));
    const error = await new BchnRpcClient(config).request('sendrawtransaction', '00').catch(e => e);
    expect(error).toBeInstanceOf(BchnRpcError);
    expect(error).toMatchObject({ code: -26, message: 'non-BIP68-final', method: 'sendrawtransaction' });
    expect(counter.requests).toBe(1);
  });

  it('should retry while the node is warming up and keep the code', async () => {
    const counter = mockResponse(rpcErrorResponse(-28, 'Loading block index...'));
    await expect(new BchnRpcClient(config).request('getblockcount')).rejects.toMatchObject({ code: -28 });
    expect(counter.requests).toBe(3);
  });

  it('should report the status of a 401 with an empty body, without retrying', async () => {
    const counter = mockResponse(() => new HttpResponse(null, { status: 401 }));
    const error = await new BchnRpcClient(config).request('getblockcount').catch(e => e);
    expect(error).toBeInstanceOf(BchnHttpError);
    expect(error.status).toBe(401);
    expect(counter.requests).toBe(1);
  });

  it('should retry a 503 without a JSON body', async () => {
    const counter = mockResponse(() => new HttpResponse('Work queue depth exceeded', { status: 503 }));
    const error = await new BchnRpcClient(config).request('getblockcount').catch(e => e);
    expect(error).toBeInstanceOf(RetryLimitExceededError);
    expect(error.cause).toMatchObject({ status: 503 });
    expect(counter.requests).toBe(3);
  });

  it('should return a null result', async () => {
    mockResponse(() => HttpResponse.json({ result: null, error: null, id: 1 }));
    await expect(new BchnRpcClient(config).request('gettxout', 'aa', 0)).resolves.toBeNull();
  });

  it('should not log with logger null', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockResponse(rpcErrorResponse(-8, 'Block height out of range'));
    await new BchnRpcClient(config).request('getblockhash', 9).catch(() => {});
    expect(spy).not.toHaveBeenCalled();
    await new BchnRpcClient({ ...config, logger: undefined }).request('getblockhash', 9).catch(() => {});
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});

describe('BchnRpcClient withOptions', () => {
  const client = new BchnRpcClient({
    url: localhostUrl,
    rpcUser: testRpcUser,
    rpcPassword: testRpcPassword,
    logger: null,
  });

  it('should override the timeout without changing the original client', async () => {
    await expect(client.withOptions({ timeoutMs: 50 }).request('getblockcount')).rejects.toThrow('timeout');
    await expect(client.request('getblockcount')).resolves.toEqual({});
  });

  it('should reject with the abort reason and not retry', async () => {
    const controller = new AbortController();
    const request = client.withOptions({ signal: controller.signal }).request('getblockcount');
    controller.abort(new Error('stopped by user'));
    await expect(request).rejects.toThrow('stopped by user');
  });
});
