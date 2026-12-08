# DSO CLI

The CLI downloads and verifies signed published releases, then generates verified token artifacts from local cache.

## Install

```bash
npm install --save-dev @jin_kim/dso-cli
```

The executable is `dso`.

Repository contributors can build from source:

```bash
npm run build --workspace @jin_kim/dso-cli
```

## Configuration

| Setting                  | Required  | Description                                        |
| ------------------------ | --------- | -------------------------------------------------- |
| `DSO_API_KEY`            | pull only | Combined `dso_<keyIdentifier>_<secret>` credential |
| `DSO_API_URL`            | pull only | Workbench API base URL                             |
| `DSO_RELEASE_TRUST_FILE` | no        | Independent local trust file path                  |

The CLI never accepts the API key as a command-line option. Remote API URLs must use HTTPS. Plain HTTP is accepted only for loopback hosts outside production.

The trust file is a local JSON object:

```json
{
  "keys": {
    "release-key-2026-01": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----\n"
  }
}
```

- Each value must be an Ed25519 public key.
- Private keys, malformed PEM values, empty key IDs, and duplicate key IDs are rejected.
- The response never supplies the public key used for trust.
- During signing-key rotation, keep both the old and new key IDs in the file until all relevant cached and published releases can be reverified.

## Production trust-key distribution

Production signing public keys are distributed separately from the npm package and the signed release envelope:

1. The release signing operator generates a key pair with `npm run signing:generate -- <release-key-id>`.
2. The operator stores the private key only in the Workbench Production signing environment.
3. The operator validates the public-key trust JSON before distribution.
4. The approved operator-controlled channel distributes the trust JSON containing only public Ed25519 keys.
5. The consumer writes that trust JSON to a local file and configures `DSO_RELEASE_TRUST_FILE` or `--trust-file`.

Example trust file:

```json
{
  "keys": {
    "release-key-2026-01": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----\n"
  }
}
```

Validate a distributed trust file before installation:

```bash
npm run signing:verify-trust -- ./trust.json
```

The CLI package must not bundle private signing keys or package public trust as an implicit trust anchor. A public-key update is a consumer configuration event, not a signed-release response field.

### Signing-key rotation

1. Generate the new key pair and obtain a new key ID.
2. Publish the new public key through the approved operator-controlled channel.
3. Change Workbench Production signing configuration to the new key ID and private key.
4. Keep the old and new public keys in each consumer trust file during the overlap period.
5. Continue verifying all existing cached releases signed by the old key until that cache window closes.
6. Remove the old public key only after the operator defines the cutoff and confirms no in-scope cached or published releases require it.

Do not remove the old key merely because the Workbench has switched to the new key. Removing it early can make previously downloaded caches unverifiable offline.

## Pull

```bash
DSO_API_KEY='dso_...' \
DSO_API_URL='https://api.example.test' \
DSO_RELEASE_TRUST_FILE="$HOME/.config/dso/trust.json" \
dso pull --release 00000000-0000-4000-8000-000000000001
```

Equivalent path overrides:

```bash
dso pull \
  --release 00000000-0000-4000-8000-000000000001 \
  --api-url https://api.example.test \
  --trust-file ./trust.json \
  --cache-dir ./.dso/cache
```

The release ID must be a UUID. The default cache path is `$XDG_CACHE_HOME/dso` or `$HOME/.cache/dso` on Linux-like systems, and `~/Library/Caches/dso` on macOS.

Each verified release is stored as:

```text
<cache-dir>/<release-id>.json
```

The CLI validates the response stream, envelope, key ID, and Ed25519 signature before writing cache. It writes a temporary file and atomically renames it over the destination. Network, schema, signature, unknown-key, and disk failures leave an existing cache file byte-for-byte unchanged.

## Verified cache reads

`dso generate` reads the deterministic `<cache-dir>/<release-id>.json` path offline. It applies a bounded read, strict UTF-8/JSON decoding, envelope parsing,
local trust-file lookup, Ed25519 verification, and release-ID matching again. Cache reads do not require `DSO_API_KEY` or an API URL and never fall back to the network.

Reverification is required because `dso pull` can only guarantee integrity at download time. A later process or user can modify the local cache, so `dso generate` treats cached bytes as untrusted until the bounded read, envelope validation, and Ed25519 signature check all succeed.

## Generate

```bash
DSO_RELEASE_TRUST_FILE="$HOME/.config/dso/trust.json" \
dso generate \
  --release 00000000-0000-4000-8000-000000000001 \
  --cache-dir ./.dso/cache \
  --output . \
  --force
```

Generation is offline and never reads `DSO_API_KEY` or an API URL. `--output` defaults to the current directory, and relative output, cache, and trust paths use the same working-directory base.

Only `tokens.json` and `tokens.css` are managed. Existing owned artifacts require an interactive confirmation or `--force`. Both artifacts are rendered and staged before replacement. Existing files are backed up and restored after rename failure.

Component and template Markdown are not generated.
