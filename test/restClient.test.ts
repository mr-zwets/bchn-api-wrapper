import { http, HttpResponse } from 'msw';
import { server } from './setupTests.js';
import { BchnHttpError, BchnRestClient } from '../src/index.js';

const localhostUrl = 'http://localhost:8332';

describe('BchnRestClient URL validation tests', () => {
  it('should create an instance with a valid URL', () => {
    const client = new BchnRestClient({url: localhostUrl});
    expect(client).toBeInstanceOf(BchnRestClient);
  });

  it('should throw an error for an invalid URL', () => {
    expect(() => new BchnRestClient({url: 'invalid-url'})).toThrow('Invalid URL');
  });

  it('should throw an error if the URL is missing', () => {
    expect(() => new BchnRestClient({url: ''})).toThrow('URL is required');
  });
});

describe('BchnRestClient Timeout Handling', () => {
  const config = {
    url: localhostUrl,
    timeoutMs: 1000, // 1 second timeout
  };
  const restClient = new BchnRestClient(config);

  it('should throw a timeout error if the request exceeds the timeout limit', async () => {
    await expect(restClient.getChainInfo()).rejects.toThrow('Request timed out');
  });

  it('should not return a timeout error if the request completes in time', async () => {
    await expect(restClient.getMempoolInfo()).resolves.toEqual({});
  });
});

describe('BchnRestClient getBlockHashByHeight', () => {
  const restClient = new BchnRestClient({ url: localhostUrl });

  it('should return an object for json and a string for hex', async () => {
    const json = await restClient.getBlockHashByHeight(5);
    expect(json.blockhash).toBe('aa');
    const hex: string = await restClient.getBlockHashByHeight(5, 'hex');
    expect(hex).toBe('aa');
  });

  it('should return the raw bytes for bin', async () => {
    const bin: Uint8Array = await restClient.getBlockHashByHeight(5, 'bin');
    expect(Array.from(bin)).toEqual([0x00, 0xff, 0x80, 0xf2]);
  });
});

describe('BchnRestClient requests', () => {
  const client = new BchnRestClient({ url: localhostUrl, logger: null });

  it.each<[string, (c: BchnRestClient) => Promise<unknown>]>([
    ['tx/aa.json', c => c.getTransaction('aa')],
    ['tx/aa.hex', c => c.getTransaction('aa', 'hex')],
    ['tx/withpatterns/aa.json', c => c.getTransactionWithPatterns('aa')],
    ['block/aa.json', c => c.getBlock('aa', true)],
    ['block/notxdetails/aa.bin', c => c.getBlock('aa', false, 'bin')],
    ['block/withpatterns/aa.json', c => c.getBlockWithPatterns('aa')],
    ['blockhashbyheight/7.json', c => c.getBlockHashByHeight(7)],
    ['headers/2/aa.json', c => c.getBlockHeaders(2, 'aa')],
    ['chaininfo.json', c => c.getChainInfo()],
    ['getutxos/aa-0/bb-1.json', c => c.getUTXOs(false, ['aa-0', 'bb-1'])],
    ['getutxos/checkmempool/aa-0.json', c => c.getUTXOs(true, ['aa-0'])],
    ['mempool/info.json', c => c.getMempoolInfo()],
    ['mempool/contents.json', c => c.getMempoolContents()],
    ['spenttxouts/aa.json', c => c.getSpentTxOuts('aa')],
    ['spenttxouts/withpatterns/aa.json', c => c.getSpentTxOutsWithPatterns('aa')],
  ])('should request %s', async (path, call) => {
    let requested = '';
    server.use(http.get(`${localhostUrl}/rest/*`, ({ request }) => {
      requested = request.url;
      return HttpResponse.json({});
    }));
    await call(client);
    // A trailing slash in the configured url should make no difference
    expect(requested).toBe(`${localhostUrl}/rest/${path}`);
    await call(new BchnRestClient({ url: `${localhostUrl}/`, logger: null }));
    expect(requested).toBe(`${localhostUrl}/rest/${path}`);
  });

  it('should have the status and reason of the node as cause', async () => {
    server.use(http.get(`${localhostUrl}/rest/*`, () =>
      new HttpResponse('Block height out of range\r\n', { status: 404, statusText: 'Not Found' })));
    const error = await client.getBlockHashByHeight(9999).catch(e => e);
    expect(error.message).toContain('Error fetching data from blockhashbyheight/9999.json: Not Found');
    expect(error.cause).toBeInstanceOf(BchnHttpError);
    expect(error.cause).toMatchObject({ status: 404, body: 'Block height out of range' });
  });

  it('should keep a network error as cause and not log with logger null', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    server.use(http.get(`${localhostUrl}/rest/*`, () => HttpResponse.error()));
    const error = await client.getChainInfo().catch(e => e);
    expect(error.cause).toBeInstanceOf(TypeError);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
