# Local protocol v2

Use the current Windows user's %LOCALAPPDATA%\DiagnosticTabBridge\v2 directory. Each request uses an independent 16-byte random nonce rendered as 32 lowercase hex digits. Write UTF-8 without BOM or trailing newline to a unique temporary file and atomically rename it to NONCE.req. Never overwrite another request.

Request format

```text
NONCE:ping
NONCE:check:exact:SITEHASH:URLHASH
NONCE:check:page:SITEHASH:URLHASH
NONCE:ensure:exact:SITEHASH:URLHASH
```

Use WHATWG URL normalization as in Extension/common.js. IPv6 literal hosts and embedded credentials are unsupported. Each hash is uppercase hexadecimal SHA-256 over UTF-8 of the nonce, one literal vertical bar, then the value below.

- SITEHASH uses the scheme and hostname without port followed by /*, for example https://example.org/*
- URLHASH uses URL.href for exact mode or URL.origin + URL.pathname for page mode.

Poll NONCE.res for up to six seconds. Verify the nonce and exact response format NONCE:STATUS. Delete only your own request and response files, even on timeout. The native host ignores requests older than eight seconds. A timeout does not cancel an in-flight browser action. Recheck manually before retrying. Run a single extension profile per Windows account.

| Status | Meaning |
| --- | --- |
| pong | Connection check succeeded |
| open | An existing tab matches |
| missing | No match during a check. No permission to open is implied |
| opened | Chrome accepted background tab creation. Page load is unverified |
| pending | A recent open request suppressed a duplicate |
| denied | Missing permission or unsupported mode |
| blocked | Local policy or adverse reputation evidence prevented opening |
| unavailable | No usable result, including missing key, stale report or quota limit |

Treat malformed messages, errors and timeouts as unavailable. The example CLI exits 0 for open or opened, 1 for missing, and 2 otherwise.
