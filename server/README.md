# Server and order logic

[api.js](api.js) builds the router used by Vite, Express and the Vercel entry point. A single server process shares one [Kitchen](domain/kitchen.js). Restarting clears carts, edits, stock reservations and tickets.

## A diner turn

1. [Session routes](http/routes.js) map charpai_01 to table 01 and both chairs to table 02. A session starts at revision zero. The client supplies its current revision and a unique request ID. Retrying the most recent request returns its saved result. Busy, stale and submitted sessions reject new turns. Inactivity expires a session after 30 minutes.
2. [Conversation](conversation.js) handles direct controls, explicit confirmation, repeats and allergy flags. Without a key it uses local answers and mock parsing.
3. [Live chat](waiter/brain.js) sends ordinary queries to Sarvam 105B with up to eight history messages. Each of up to four chat requests can select one native function. Read results are appended with the matching tool call ID.
4. The server validates arguments. Menu, quote, cart and recommend return data. Staff and edit_cart return a terminal backend message. No tool can submit. Invalid calls or exhausted loops ask for clarification.
5. The [cart rules](../shared/orders.js) calculate quantities and prices. Review records item versions, quantities and prep estimates. Confirmation checks stock again before reserving portions and sending one ticket. A rejection restores stock. The [staff routes](http/staff.js) require the configured bearer password.
6. Sarvam 105B writes live answers and menu overviews directly in the diner’s language. The server uses speech hints, script, language requests and conversation context. It checks the output script before playback. For kitchen readbacks, 105B renders the checked message and the server compares the numbers. Sarvam Translate runs only as a fallback for English text. If language or number checks still fail, the app keeps the original text and skips speech. These checks cannot verify meaning or distinguish languages sharing a script. The monitor labels direct replies, rendering and fallback calls separately.

## API contracts

| Method and path | Input or result |
| --- | --- |
| GET /api/mode | Returns whether the server is in mock mode |
| POST /api/session | Seat ID in `seat`. Returns session, revision, table and stock |
| POST /api/turn | Session, revision, requestId and either text with optional detected language or an action object |
| POST /api/end | Session to close |
| POST /api/listen | WAV body up to 1 MB. Optional language query parameter |
| POST /api/speak | Text and language. Returns streamed MP3 |
| GET /api/screens | Latest order for each table |
| GET or POST /api/staff | Authenticated snapshot or stock, ticket and order changes |

## Messages and recovery

| Message | Meaning and next step |
| --- | --- |
| “Could you clarify what you would like?” | No actionable intent. Name a dish or describe the preference. |
| “Please clarify the item and quantity.” | The proposed edit was invalid. Restate the dish and count. |
| “Staff review is required before ordering.” | A safety hold blocks ordering. Speak to staff. |
| “Please review your order before confirming.” | The previous readback is no longer current. Review again. |
| “Thank you! The kitchen received your order.” | A receipt exists and portions were reserved. |

The [menu importer](import-menu.mjs) checks prices and coverage before replacing [cached notes](data/menu-notes.json). Staff recipe fields override typical recipes. Notes cannot verify allergens, cross-contact or dietary suitability.

## Portion accounting

[Kitchen](domain/kitchen.js) validates a draft and reserves each line through [inventory](domain/inventory.js) in the same synchronous operation. Confirming twice cannot duplicate a reservation. Rejecting releases the ticket once. Preparing and serving leave stock unchanged. The [dashboard inventory editor](../public/staff/inventory.js) keeps live counts separate from unsaved values.
