# Server and order logic

[api.js](api.js) builds the router used by Vite, Express and the Vercel entry point. A single server process shares one [Kitchen](domain/kitchen.js). Restarting clears carts, edits, stock reservations and tickets.

## A diner turn

1. [Session routes](http/routes.js) map charpai_01 to table 01 and both chairs to table 02. A session starts at revision zero. The client supplies its current revision and a unique request ID. Retrying the most recent request returns its saved result. Busy, stale and submitted sessions reject new turns. Inactivity expires a session after 30 minutes.
2. [Conversation](conversation.js) handles button actions, allergy warnings, repeats, menu lookups, supported phrases, offered choices and confirmation. [Local suggestions](waiter/suggest.js) extract clear budgets, mildness, negated tastes and categories. Text without a key uses the [mock parser](waiter/mock.js).
3. In live mode, unresolved inputs use [Sarvam 105B](waiter/model.js) with the menu IDs, preferences, draft and last four history messages. Output is capped at 420 tokens. Malformed JSON asks for clarification. No second model runs in parallel.
4. [Response logic](waiter/respond.js) applies the intent to the current session. [Recommendations](domain/recommend.js) filter stock, restrictions, time and budget, score preferences and return up to three choices. Full meals can combine mains with breads or rice. Missing portion sizes remain unverified. Asking for a recommendation does not submit an order.
5. The [cart rules](../shared/orders.js) calculate quantities and prices. Review records item versions, quantities and prep estimates. Confirmation checks stock again before reserving portions and sending one ticket. A rejection restores stock. The [staff routes](http/staff.js) require the configured bearer password.
6. [Language selection](waiter/language.js) chooses the reply language. Sarvam Translate handles non-English output when a local reply is unavailable. A failed script or number check may invoke the same 105B model for translation. If both attempts fail, the UI shows text only.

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
