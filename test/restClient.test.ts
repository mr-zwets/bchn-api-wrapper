import { BchnRestClient } from '../src/index.js';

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
