# DineFlow feature checklist

DineFlow lets a diner explore a 3D dhaba, ask a multilingual waiter about food, review an order and follow it through kitchen service.

**5 Sarvam products · 6 callable kitchen tools · 11 configured languages · 12 dishes · 3 seats · 2 tables**

Checked items are implemented in the application. They do not imply that every live language, voice or question has passed testing. Open items at the end are verification tasks.

## 1. Sarvam products integrated

| Product and identifier | When it runs | Information flow |
| --- | --- | --- |
| Saaras v4 · `saaras:v4` | A diner speaks with the microphone enabled | WAV audio and optional language hint → `/speech-to-text` in codemix mode → transcript and detected language. Typed queries skip this step. |
| Sarvam 105B · `sarvam-105b` | Live conversation, menu overviews and localized kitchen messages | Query, context and tools → `/v2/chat/completions` → tool request or direct answer in the diner’s language. Read results return to 105B for follow-up reasoning. |
| Sarvam Translate v1 · `sarvam-translate:v1` | Fallback for English text when a non-English reply is needed | English text and target language → `/translate` → candidate translation. The app checks its script and numbers before playback. |
| Bulbul v3 · `bulbul:v3` | Spoken playback is enabled and the answer passes validation | Final text and language → `/text-to-speech/stream` → streamed MP3 using the Shubh voice. |
| Document AI · document parsing jobs | A developer explicitly refreshes the menu | Menu.docx → `/doc-ai/v1/job/parse` → poll status and retrieve results → check prices, coverage and pairings → save typical dish notes. This runs separately from diner queries. |

**Typical voice path** — Microphone → Saaras → 105B ↔ kitchen lookups → validated native-language answer → Bulbul. Translate is conditional. Direct controls, confirmation and safety checks can bypass conversational inference.

## 2. Six tools available to 105B

DineFlow implements these functions on the server. Sarvam requests them through the chat API. The examples describe intended behavior. Actual tool selection depends on the conversation.

| Function | What it can do | Example diner request |
| --- | --- | --- |
| `menu` | Read prices, remaining stock, availability and prep time. With dish IDs, retrieve recipe details and typical pairings. | “What goes well with Dal Makhani?” |
| `recommend` | Rank up to three options using availability, budget, party size, time, diet, tastes, dislikes and meal preferences. Remember supplied preferences in this session. | “Suggest a mild dinner for two under ₹500.” |
| `quote` | Check quantities and constraints and calculate a total without editing the cart. | “How much for two Butter Naan and one Dal Makhani?” → ₹280 at catalog prices. |
| `cart` | Read the current draft and most recent order status for this table. | “What have I added so far?” |
| `edit_cart` | Add items, update quantities, remove dishes, clear the draft or request a review. Only verified customizations are accepted. | “Change the Butter Naan quantity to three.” |
| `staff` | Send the original request to staff for the current table. A safety ticket also pauses ordering. | “Please ask the staff about nut cross-contact.” |

The model has **no submission, inventory-editing, payment or staff-status tool**. Draft edits and staff requests end the tool loop with a server acknowledgment. A broad menu request can trigger a server lookup before 105B writes the overview. The monitor distinguishes this from a model-selected tool.

## 3. Diner experience

- [x] Explore a first-person Three.js dhaba with a kitchen, tandoor, charpai, furniture and roadside scenery.
- [x] Walk with WASD, look with the mouse and navigate around solid objects.
- [x] Sit with E, stand with Space and use Esc to cancel or pause.
- [x] Map the charpai to Table 01 and both dining chairs to Table 02.
- [x] Scan a highlighted QR stand with a virtual phone, including scan animation and confirmation feedback. No webcam is required.
- [x] Start a table-bound waiter session with the current stock and any active order status.
- [x] Use text, speech, the dish selector and quantity controls.
- [x] Use low-quality rendering or F3 performance statistics.

## 4. Conversation, speech and language

- [x] Accept open-ended questions, comparisons, recommendations and follow-ups in live mode.
- [x] Provide the model with up to eight prior messages, the current draft and session preferences.
- [x] Allow up to four sequential chat calls in the ordinary tool loop. Validate tool names, arguments and permitted operations.
- [x] Configure English, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia.
- [x] Use script, detected language, explicit switch requests and conversation context. Support code-mixed inputs such as Tanglish and Hinglish.
- [x] Let 105B answer directly in the diner’s language. Preserve catalog names and prices in the full menu overview.
- [x] Check generated price amounts against tool results and compare numbers when rendering kitchen readbacks.
- [x] Fall back to text without incorrect-language speech when localization checks fail.
- [x] Capture short 16 kHz WAV turns, ending after about 1.25 seconds of silence or 18 seconds of speech.
- [x] Select a microphone language or use automatic detection. Pause listening during playback.
- [x] Mute, retry, repeat, end a session and release microphone tracks. Retry playback independently of submitting an order.

## 5. Menu and ordering

- [x] Maintain a shared catalog for the board, waiter and kitchen calculations.
- [x] Offer four mains, three breads, two rice dishes and three beverages.
- [x] Browse by category while retaining the draft. Exclude unavailable dishes from the full menu.
- [x] Fall back to the current grouped menu when a generated overview is missing, incomplete or stale.
- [x] Use imported descriptions, methods and pairings. Give staff-entered recipe details precedence.
- [x] Support recommendations and price quotes without automatically adding items.
- [x] Validate item IDs, quantities from 1 to 99 per dish, supported customizations, budget and available portions.
- [x] Show a draft readback with quantities, total and estimated preparation time.
- [x] Require a separate affirmative confirmation or Confirm order button before submission.
- [x] Recheck stock, active table orders and the reviewed quantities, versions and prep estimates. Re-review changed details.
- [x] Reserve portions and create a receipt once. Prevent a second active order for the table.
- [x] Escalate recognized allergy or cross-contact concerns to staff. Typical recipe notes cannot establish safety.

## 6. Kitchen and service

- [x] Protect staff routes with a kitchen password. Show up to 50 recent orders, open tickets, inventory and workload.
- [x] Edit stock, temporary availability, preparation estimates and recipe details. Reject stale inventory edits.
- [x] Add three minutes per accepted or preparing order to dish estimates. Use the longest dish estimate for the draft.
- [x] Advance orders through Order received → Accepted → Preparing → Ready → Served.
- [x] Allow rejection before Ready and restore reserved portions on rejection.
- [x] Resolve service tickets and handle requests tied to the originating table.
- [x] Refresh the visible staff dashboard every two seconds and poll table displays again 1.5 seconds after each attempt.
- [x] Show the latest receipt and status on the correct TV. Retain the last verified display when connectivity is lost.

## 7. Monitoring, setup and reliability

- [x] Inspect the latest 40 accepted turns in the local Vite monitor, including tool requests, arguments, results, elapsed times and replies.
- [x] Distinguish local handling, server menu lookups, direct model replies, rendering and Translate fallbacks.
- [x] Reject stale or busy turns and replay the saved result for a retry of the most recent request ID.
- [x] Expire inactive sessions after 30 minutes. Keep provider credentials on the server.
- [x] Support text-only mock mode without a key, a local live mode and a public mock demonstration.
- [x] Provide offline unit tests, a fake-provider HTTP test, a production build and an isolated browser workflow with a virtual microphone.

**Local setup** — From D:/dineflow use Node.js 22.24 or newer, install dependencies with `npm.cmd ci` on a fresh checkout and run `npm.cmd run dev`. Set `SARVAM_API_KEY` for paid live calls and `KITCHEN_PASSWORD` for staff access in the local .env. Restart after changes. Use the same host and port for the diner and kitchen.

**Local pages** — [Diner](http://127.0.0.1:5173/) · [Kitchen](http://127.0.0.1:5173/kitchen) · [Monitor](http://127.0.0.1:5173/monitor)

**Last recorded verification** — 27 offline tests passed, along with the production build and mock Edge workflow. Run `npm.cmd run check` to repeat them. These tests use simulated provider responses.

## 8. Remaining live checks

- [ ] Speak “சாப்பிட என்ன இருக்கு?” and compare the transcript, available dishes, prices, Tamil answer and spoken playback.
- [ ] Check direct responses and explicit switches across all 11 languages, including mixed-language follow-ups.
- [ ] Compare the tool trace for a recommendation, a quote and a requested cart edit. Only the edit should change the draft.
- [ ] Verify that an English fallback preserves quantities, prices and preparation time after translation.
- [ ] Measure response latency and paid call counts on long menus and multi-tool turns.
- [ ] Diagnose microphone and transcription failures before the conversation endpoint. The current turn monitor cannot show failed audio requests that produced no turn.

**Prototype limits** — Stock, orders, session history and monitor entries live in memory. Restarts clear them and separate server instances do not share state. No persistent customer profiles, payments or production diner authentication are implemented. Script and number checks cannot guarantee the meaning of generated text. The local monitor exposes accepted diner turns to anyone with access to that endpoint.
