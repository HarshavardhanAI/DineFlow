# Verification

Run from the DineFlow root on Node 22.24 or newer with Edge installed.

| Command | Coverage |
| --- | --- |
| `npm.cmd test` | Unit tests and a loopback Express contract test with a fake Sarvam transport |
| `npm.cmd run build` | Production bundle and application imports |
| `npm.cmd run test:browser` | Isolated mock server on 5197, staff sign-in, inventory, virtual mic, three seat flows and kitchen status |
| `npm.cmd run check` | All three steps, stopping on failure |

These commands make no paid model calls. The [connectivity test](unit/connectivity.mjs) checks the speech adapter, single-model response handling, cart review, duplicate confirmation, inventory, staff access and table screen output. The browser test uses a temporary password and a separate in-memory kitchen.

[Portion accounting](unit/inventory-test.mjs) covers duplicate confirmation, stale inventory edits, sellout and recovery. The Edge run keeps an edit open while two diners reserve five naan, rejects one ticket and serves the other. It checks both the visible count and the staff API.

## Optional live tests

Scripts in [live](live/) are excluded from the default checks. They may send synthetic prompts or audio to Sarvam and use credits. Run them only when a paid check is intended. Use paths from the repository root, for example `node --env-file=.env tests/live/acceptance.mjs 3,4`. Speech tests need a running local app. Cached transcripts and API replies can affect replay results.

[Earlier conversation tests](../TEST-RESULTS.md) and [earlier voice tests](../VOICE-RESULTS.md) describe previous versions. Their pass counts do not establish current recognition accuracy.
