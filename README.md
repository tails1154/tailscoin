# Tailscoin

Tailscoin is a separate, Monero-based cryptocurrency network for learning and experimentation. It uses Monero's privacy-preserving transaction technology, but has its own network identity, address prefixes, ports, and genesis nonce so it does not connect to Monero.

This checkout is a development preview, not a finished public currency. Do not use real money, promise returns, sell coins, or run a public mainnet until the consensus rules, wallet behavior, networking, licensing, security, and legal requirements have been independently reviewed.

## What is included

- `tailscoind` — daemon and blockchain node
- `tailscoin-wallet-cli` — command-line wallet
- `tailscoin-wallet-rpc` — wallet RPC service
- Monero-derived privacy and consensus code, retained under its upstream license

## Build on Linux

Install the dependencies listed in [the upstream build guide](docs/MONERO_UPSTREAM_README.md), then run:

```sh
cmake -S . -B build -D CMAKE_BUILD_TYPE=Release -D BUILD_TESTS=ON
cmake --build build -j2
```

The binaries will be in `build/bin/`.

## GUI dashboard

After building, start the local dashboard with:

```sh
node gui/server.js
```

Open <http://127.0.0.1:19890>. It reads node status from the local daemon RPC and binds only to localhost by default.

## Safe local smoke test

Start a private local node with no peer discovery:

```sh
mkdir -p .tailscoin-data
build/bin/tailscoind --data-dir .tailscoin-data --offline --no-zmq --fixed-difficulty 1 --start-mining 1 --mining-threads 1
```

In another terminal, check it through the local RPC endpoint:

```sh
curl http://127.0.0.1:19881/get_info
```

Stop the node with `Ctrl-C`. The `.tailscoin-data/` directory is local test data and is ignored by Git.

## Before any public network

1. Pick and document the monetary policy and hard-fork schedule.
2. Regenerate and review a deliberate genesis block; never reuse a Monero genesis block.
3. Add integration tests for address encoding, chain separation, reorgs, fees, and wallet recovery.
4. Run fuzzing, sanitizers, reproducible builds, and an independent security audit.
5. Publish source, binaries, checksums, a threat model, and a responsible-disclosure contact.

## License and attribution

Tailscoin contains code from Monero and other upstream projects. See [LICENSE](LICENSE) and [the preserved upstream documentation](docs/MONERO_UPSTREAM_README.md) for applicable notices. Tailscoin must keep the upstream license and attribution requirements.
