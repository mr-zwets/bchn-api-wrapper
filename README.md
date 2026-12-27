# BCHN-API-Wrapper

This library is a Typescript wrapper for interacting with the Bitcoin Cash Node (BCHN) RPC and REST interfaces.

## Compatibility

RPC and REST interface types compatible with **BCHN v29.2.0**.

## Features

The library is a simple wrapper for using the BCHN REST and RPC-endpoints in a type-safe way.

The library is designed to be easy to use and get started with.

The library has good documentation, automated tests and zero dependencies.

## Details

The `BchnRestClient` uses a class with unique methods for each of the endpoints.

The `BchnRpcClient` uses a request function which uses generics to type arguments and responses.

The **REST API** is ideal for **read-only** access to general blockchain information such as transactions, blocks, and UTXO data. In contrast, the **RPC API** allows for **full interaction** with the Bitcoin Cash node, including managing the built-in wallet, sending transactions, performing mining operations, and issuing control commands like pruning or stopping the node. While the REST API provides 13 endpoints, the RPC API offers a much broader set of 137 commands, plus typed interfaces for 5 hidden commands which are useful on regtest, such as `setmocktime`.

## Configuration

To use the RPC and REST APIs on your BCHN node, you need to enable them in your node's configuration file.

<details>
  <summary>BCHN Configuration</summary>
  In the BCHN '.conf' file add the following settings:

  ```bash
    server=1
    rest=1
    txindex=1
    rpcuser=rpcuser
    rpcpassword=rpcpassword
    rpcallowip=127.0.0.1
    rpcport=8332
  ```

  To learn more about the `.conf` settings, see the [BCHN documentation](https://docs.bitcoincashnode.org/doc/bitcoin-conf/).
</details>

Note that the REST-endpoints can be made public, but the RPC-endpoints should never be made public. If you want to use the RPC-endpoints of your own node remotely, you need a secure connection using SSL/TLS to encrypt your communication and protect your credentials and data from being exposed. Additionally, ensure you have strong, unique RPC credentials (username and password) set in your node's configuration file.

## Install

Install the BCHN-API-Wrapper from NPM with:

```bash
pnpm install @mr-zwets/bchn-api-wrapper
```

## REST usage

The `BchnRestClient` is a wrapper over the 13 BCHN REST-endpoints. For the list of the BCHN REST-endpoints see the [REST documentation](https://docs.bitcoincashnode.org/doc/REST-interface/).

The `RestClientConfig` object accepts optional parameters for `logger` & `timeoutMs`. Use `logger: null` to disable logging.

### REST example

```ts
import { BchnRestClient, type RestClientConfig } from '@mr-zwets/bchn-api-wrapper'

// Create the RestClientConfig
const clientOptions: RestClientConfig = {
  url: "http://localhost:8332",
}
// Instantiate the REST client to query your BCHN node
const restClient = new BchnRestClient(clientOptions)

// Get the latest blockhash
const chainInfo = await restClient.getChainInfo()
const latestBlockHash = chainInfo.bestblockhash
console.log(`The latest blockhash is ${latestBlockHash}`)

// Get block info with includeTxDetails flag
const fullBlockInfo = await restClient.getBlock(latestBlockHash, true)
console.log(JSON.stringify(fullBlockInfo))
```

## RPC usage

The `BchnRpcClient` is a thin type-wrapper over the actual RPC endpoints, with request interfaces for each endpoint. For a complete list of all BCHN RPC-endpoints see the [RPC documentation](https://docs.bitcoincashnode.org/doc/json-rpc/).

The `RpcClientConfig` object accepts optional parameters for `logger`, `timeoutMs`, `retryDelayMs` & `maxRetries`. Use `logger: null` to disable logging.

Use `withOptions` to change the timeout or pass an abort signal for specific calls:

```ts
await rpcClient.withOptions({ timeoutMs: 120_000 }).request<GenerateToAddress>("generatetoaddress", 500, address)
```

The library does not currently support making batched RPC requests.

### RPC example

```ts
import { BchnRpcClient, type RpcClientConfig, type GetBestBlockHash, type GetBlockVerbosity1 } from '@mr-zwets/bchn-api-wrapper'

// Create the RpcClientConfig
const clientOptions: RpcClientConfig = {
  url: "http://localhost:8332",
  rpcUser: "rpcuser",
  rpcPassword: "rpcpassword"
}
// Instantiate the RPC client to query your BCHN node
const rpcClient = new BchnRpcClient(clientOptions)

// Get the latest blockhash
const latestBlockHash = await rpcClient.request<GetBestBlockHash>("getbestblockhash")
console.log(`The latest blockhash is ${latestBlockHash}`)

// Get verbosity1 info about the latest block contents
const fullBlockInfo = await rpcClient.request<GetBlockVerbosity1>("getblock", latestBlockHash, 1)
console.log(JSON.stringify(fullBlockInfo))
```

### RPC errors

- `BchnRpcError`: the node returned an error. Has the `code` and `method`, and is only retried while the node is warming up (`-28`).
- `BchnHttpError`: HTTP error without an RPC error, such as a `401` for wrong credentials. Has the `status` and `body`. The REST client sets it as the `cause` of its errors.
- `RetryLimitExceededError`: a timeout, connection failure or HTTP 5xx that remained after `maxRetries`. The last error is the `cause`.

```ts
try {
  await rpcClient.request<SendRawTransaction>("sendrawtransaction", txHex)
} catch (error) {
  if (error instanceof BchnRpcError && error.code === -26) console.log(`Rejected: ${error.message}`)
  else throw error
}
```

Node.js' built-in `fetch` gives up after 5 minutes without a response, also with a higher `timeoutMs`.

Retries are off by default. Be careful with `maxRetries` for calls like `sendtoaddress`: a request that timed out may still have been executed by the node.

### Run Tests

The library has automated tests using vitest, run the testing suite with:

```bash
pnpm run test
```
