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

## GUI wallet client

Start the node in online mode, start wallet RPC, then start the LAN-accessible client:

```sh
build/bin/tailscoind --data-dir .tailscoin-data --rpc-bind-ip 127.0.0.1 --p2p-bind-ip 0.0.0.0 --p2p-bind-port 19880
build/bin/tailscoin-wallet-rpc --wallet-dir .tailscoin-wallets --daemon-address http://127.0.0.1:19881 --rpc-bind-ip 127.0.0.1 --rpc-bind-port 19883 --disable-rpc-login
TAILSCOIN_GUI_TOKEN='choose-a-long-random-token' node gui/server.js
```

Open `http://<raspberry-pi-ip>:19890/?token=choose-a-long-random-token`. The client supports node status, wallet creation/opening, balance, address display, refresh, and transfers. The GUI binds to `0.0.0.0` by default; wallet and daemon RPC remain on localhost.

For peer-to-peer operation, forward TCP port `19880` to the Pi and give trusted peers your public address. A single running node is not yet a decentralized network; other independently operated Tailscoin nodes must exist and share the same consensus/network settings.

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
