import type { CreateRawTransaction, GetBlockTemplate, PrioritiseTransaction, RpcRequest, WalletCreateFundedPsbt } from '../src/index.js';

// Checked by `pnpm test:types`, vitest itself does not check types
describe('Request types', () => {
  it('should accept every kind of transaction output', () => {
    const outputs: CreateRawTransaction['params'][1] = [
      { 'bchtest:address': 0.1 },
      { 'bchtest:address': '0.1' },
      { 'bchtest:address': { amount: 0.1, tokenData: { category: 'aa', amount: '1000', nft: { capability: 'none' } } } },
      { data: 'abcd' },
      { data: ['ab', 'cd'] },
    ];
    const psbtOutputs: WalletCreateFundedPsbt['params'][1] = outputs;
    expect(psbtOutputs).toHaveLength(5);
  });

  it('should reject the misspelled token key, which would burn the tokens', () => {
    const output = { amount: 0.1, tokendata: { category: 'aa', amount: '1000' } };
    // @ts-expect-error the node only reads `tokenData`
    const outputs: CreateRawTransaction['params'][1] = [{ 'bchtest:address': output }];
    expect(outputs).toHaveLength(1);
  });

  it('should have params as a list', () => {
    const template: GetBlockTemplate['params'] & RpcRequest['params'] = [{ longpollid: 'aa' }];
    const prioritise: PrioritiseTransaction['params'] = ['txid', 0, 1000];
    expect([template, prioritise]).toHaveLength(2);
  });
});
