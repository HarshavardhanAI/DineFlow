# DineFlow

The companion workspace includes DineFlow-Script.pdf for the five-minute demo with Tamil voice prompts and staff dashboard cues.


The workspace DineFlow-Video.png is a 4K overview for the demo closing segment. It separates menu import from live speech and shows the confirmation step.


## Judge walkthrough

**[Launch DineFlow and talk to the waiter](https://dineflow-pi.vercel.app/)**

Judges can use the public diner without installing anything, signing in, or supplying an API key. Open the link in desktop Chrome or Edge with sound on.

1. Click **Enter Dhaba**. Use **W/A/S/D** to walk to a chair or the charpai. Press **E** to sit.
2. Aim the crosshair at the QR stand. When it highlights, left-click to scan with the virtual phone. No camera is needed.
3. When the waiter opens, click **Enable mic**, allow microphone access and wait for **Listening…**.
4. Ask **“How much is one Butter Naan?”** or **“ஒரு பட்டர் நான் விலை என்ன?”** Pause after speaking. Check the transcript and listen for **₹50** in the reply. This price check leaves the cart unchanged.

If the microphone is blocked, allow it in the browser’s site settings and reload. You can also type the same question to test spoken replies. If you see **Development mock**, check [voice mode](https://dineflow-pi.vercel.app/api/mode). Live mode returns `{"mock":false}`.

DineFlow is a first-person 3D simulation of a Punjabi roadside dhaba. Walk in, sit on a charpai or chair, scan a table QR code with a virtual phone, and order by voice or text. Kitchen staff can manage stock and move the order from **Received** to **Served** while the diner follows its progress on a TV inside the scene.

[Local kitchen walkthrough](#local-kitchen-walkthrough) · [Quick start](#quick-start) · [Try an order](#try-an-order) · [Sarvam AI](#how-the-five-sarvam-products-work-together) · [Kitchen dashboard](#kitchen-dashboard) · [Tests](#tests)

[Feature and Sarvam integration checklist](docs/DineFlow-Checklist.md) · 45 implemented features, five Sarvam products, six callable tools and six remaining live checks.

## Local kitchen walkthrough

For a narrated six-minute demo, use the local diner, /kitchen and /monitor on one server. Sign in to the kitchen off camera. With live voice enabled, ask for a quote, check that the draft stays empty, then follow the ₹400 order below through service. Record rejection and allergy escalation separately on a free table.

For the optional staff demo, run both tabs on one local server. Local inventory starts at 12 portions per dish and resets on restart.

1. Follow [Quick start](#quick-start). Set `KITCHEN_PASSWORD` in your local `.env`. Leave `SARVAM_API_KEY` blank for a repeatable text demo without API charges. A valid key enables live conversation and speech.
2. Open the diner and `/kitchen` on the same host and port in two desktop tabs. Sign in with your chosen password. Under **Stock and preparation**, find **Butter Naan** and check **Portions left**.
3. In the diner, click **Enter Dhaba**, walk to the charpai with W/A/S/D, and press **E**. Aim at the QR stand and left-click. Type **3 Butter Naan, 1 Dal Makhani, 1 Sweet Lassi**. Expect a ₹400 draft. Check the quantities before confirming.
4. Click **Confirm order**. Switch to the kitchen and look for Table 01. The visible dashboard polls every two seconds. Follow the counts below.
5. Choose **Accept → Preparing → Ready → Served** and check the in-scene TV. To demonstrate restoration instead, choose **Reject** on the received ticket before serving.

| On a fresh server | Butter Naan | Dal Makhani | Sweet Lassi |
| --- | ---: | ---: | ---: |
| Draft only | 12 | 12 | 12 |
| Confirmed | 9 | 11 | 11 |
| Served | 9 | 11 | 11 |
| Rejected instead | 12 | 12 | 12 |

**Try a sellout.** Set a dish to one portion and save. Confirm one serving at a free table. The count reaches zero and the dish goes off menu. Reject that order to restore one portion. **Set portions** replaces the remaining quantity. **Portions left** stays live during edits. If another order changes the same row before saving, choose **Discard edits and refresh**, then reapply the edit to the latest count.

**Optional live demo.** With a Sarvam key, allow microphone access and ask “எனக்கு காரமா ஒரு combo recommend பண்ணு”. Pick a numbered option with “இதுல எனக்கு combo 1 குடு.” Check the readback before confirming. If speech fails, type the same request and check the local monitor. Live provider calls may use credits.

## What you can try

| Mode | How to start | What to expect |
| --- | --- | --- |
| Hosted voice | [Open the public diner](https://dineflow-pi.vercel.app/) | Speak or type a question and hear the waiter reply. |
| Local mock | Leave `SARVAM_API_KEY` blank | Walk through the dhaba, scan a table QR and order by text. Local rules handle the conversation. |
| Local live waiter | Configure `SARVAM_API_KEY` and restart | Talk or type in 11 configured languages. Sarvam 105B can look up dishes, compare choices and prepare a draft. Live calls consume credits. |
| Staff dashboard | Set `KITCHEN_PASSWORD` on the same server | Edit stock, handle service requests and advance confirmed orders on the table TVs. |

**Try one complete order.** Ask “How much for two Butter Naan and one Dal Makhani?” The catalog total is ₹280. A quote leaves the cart unchanged. Ask to add those dishes, check the readback, then confirm. The kitchen checks stock again before reserving portions.

## DineFlow in pictures

![The open-front 3D dhaba with a charpai, dining chairs and the kitchen beyond](docs/screenshots/dhaba.jpg)

| Scan the table QR | Talk to the AI waiter |
| --- | --- |
| ![A virtual smartphone scanning the QR code on the low table](docs/screenshots/qr-scan.jpg) | ![The Sarvam AI waiter greeting the diner at Table 01](docs/screenshots/ai-waiter.jpg) |
| **Check the confirmed order** | **Manage the kitchen** |
| ![Table 01 TV showing an order received for ₹400](docs/screenshots/confirmed-order.jpg) | ![Staff dashboard with service requests, orders and editable stock](docs/screenshots/kitchen.jpg) |

Open any screenshot to see it at full size. The dashboard shows simulated orders from a test run.

## Quick start

Use Node.js 22.24 or newer, npm, and a desktop browser with WebGL. Edge and Chrome are good choices for the microphone and pointer-lock controls.

```powershell
git clone https://github.com/HarshavardhanAI/DineFlow.git
cd DineFlow
npm.cmd ci
Copy-Item .env.example .env
```

In an existing checkout, keep your current `.env`. Set these values before starting the server.

| Variable | Purpose |
| --- | --- |
| `SARVAM_API_KEY` | Enables live Sarvam calls. Leave blank for the text-only development mock. |
| `KITCHEN_PASSWORD` | Set a long, unique staff password. Leaving it blank disables staff access. |

Keep both secrets in `.env`. Never commit the file or use a `VITE_` prefix for either secret. Restart the server after changing it.

```powershell
npm.cmd run dev
```

Open the URL printed by Vite, usually [the dining room](http://localhost:5173/). Open [the kitchen](http://localhost:5173/kitchen) in another tab on the **same server**. If Vite chooses another port, use that port for both tabs.

To run the production build locally, run `npm.cmd run build` followed by `npm.cmd start`. The Express server serves [the built app](http://127.0.0.1:4173/) and [staff dashboard](http://127.0.0.1:4173/kitchen).

## Vercel demo

The Vite build serves the dining room. [The Vercel function](api/index.js) routes API calls to Express. Production uses sensitive server-side SARVAM_API_KEY and KITCHEN_PASSWORD settings. Redeploy after changes. In-memory sessions and orders can reset or differ across function instances. Use the local server for a shared kitchen demo. Restrict public traffic and monitor paid usage.

## Try an order

1. Click **Enter Dhaba** and walk to the charpai or either dining chair. Press **E** to sit.
2. Aim the crosshair at the QR stand. When it highlights, left-click. The phone rises, displays a moving scan line, and confirms the table with a checkmark and sound. No webcam is required.
3. In live mode, click **Enable mic** and allow microphone access. Pause briefly between turns. You can also type or use the dish selector and quantity buttons.
4. Ask about the menu, pick a dish, and check the quantity, total and preparation estimate. Say **“Send it”** or click **Confirm order** after the readback.
5. Watch the corresponding TV. In the staff tab, accept the order and advance its status. Scan again to contact the waiter about an active order.

### Example conversation

The following example assumes both rice dishes are in stock. Wording and estimates vary.

| Diner | Waiter |
| --- | --- |
| Rice-ல என்ன variety இருக்கு? | ஜீரா ரைஸ் ₹120, வெஜ் பிரியாணி ₹180. எது வேண்டும்? |
| எது காரமாக இருக்கும்? | வெஜ் பிரியாணி பொதுவாக ஜீரா ரைஸை விட காரமாக இருக்கும். வெஜ் பிரியாணி வேண்டுமா? |
| ஆ, veg biryani குடுங்கள். | ஒரு வெஜ் பிரியாணி, மொத்தம் ₹180. சுமார் 18 நிமிடங்கள் ஆகும். ஆர்டரை அனுப்பட்டுமா? |
| Sorry, I can't get you. | One Veg Biryani, ₹180. Estimated time is 18 minutes. Shall I send it? |
| Send it. | Thank you! The kitchen received your order. |

The second question compares the two rice options. Accepting the suggestion adds one portion to the draft. Asking for a repeat preserves that draft. Only the final confirmation reserves stock and sends the order.

**Without a key**, the assistant displays **DEVELOPMENT MOCK**. Try typing “3 Butter Naan, 1 Dal Makhani, 1 Sweet Lassi” and check the ₹400 total. This mode uses simple text rules and the same kitchen workflow. It does not test live speech or multilingual model quality.

## Live query flow

Sarvam 105B writes live answers and menu overviews directly in the diner’s language. The server uses speech hints, script, language requests and conversation context. It checks the output script before playback. For kitchen readbacks, 105B renders the checked message and the server compares the numbers. Sarvam Translate runs only as a fallback for English text. If language or number checks still fail, the app keeps the original text and skips speech. These checks cannot verify meaning or distinguish languages sharing a script. The monitor labels direct replies, rendering and fallback calls separately.

![Sarvam 105B and kitchen tools](docs/DineFlow-Query.png)

[Scalable diagram](docs/DineFlow-Query.svg) · [One-page PDF](docs/DineFlow-Query.pdf)

## Waiter tools

DineFlow exposes six [server functions](server/waiter/brain.js) to 105B. A normal live turn can use up to twelve previous messages and four sequential chat calls of up to 720 output tokens each. Rendering and fallback requests can add calls.

| Function | Result |
| --- | --- |
| `menu` | Current availability, prices, preparation times and optional dish details |
| `recommend` | Up to three ranked choices based on preferences, budget, time and stock |
| `quote` | A checked total for proposed items without changing the draft |
| `cart` | The current draft and latest order status at this table |
| `edit_cart` | Add, remove, adjust or clear items, or request a review |
| `staff` | Raise a service request or flag an allergy concern for staff |

Read results return to 105B for an answer. Cart edits and staff requests end the tool loop with a server acknowledgment. Only a separate diner confirmation can submit the reviewed draft. The server checks quantities, dish versions, preparation estimates and available portions at submission.

## Local waiter monitor

With Vite on loopback, open [the monitor](http://127.0.0.1:5173/monitor) alongside the diner page. It shows the latest 40 accepted turns across tables, including transcripts, tool arguments, results and replies. Anyone with access to the local endpoint can see them. Restart Vite to clear the in-memory trace. Production builds omit the monitor. A failed recording or transcription can stop before a turn reaches this page. To verify offline, use mock mode and check that a typed question shows local handling and a reply.

Broad menu questions such as “சாப்பிட என்ன இருக்கு?” and “What is there to eat?” trigger a read-only server menu lookup before 105B describes the available dishes. If the reply is missing or incomplete, the waiter lists current dishes and prices by category. The monitor labels this lookup separately from model-selected tools. Run `npm.cmd test` to check both paths offline.

## How the five Sarvam products work together

**Check the running mode** by opening [the local mode endpoint](http://localhost:5173/api/mode) while the development server is running. `{"mock":true}` means text-only simulation. `{"mock":false}` means the server has a key configured. To check the four live conversation integrations, place a spoken order in a supported language other than English and check the transcript, cart changes, native reply and audio playback.

| Product | Model and endpoint used by DineFlow | Role |
| --- | --- | --- |
| Document AI | `POST /doc-ai/v1/job/parse` | Parses Menu.docx once per refresh. The server looks up cached notes by dish ID. |
| Saaras | `saaras:v4` · `POST /speech-to-text` | Transcribes a spoken turn in `codemix` mode and returns the detected language. Typed messages skip this step. |
| Sarvam 105B | `sarvam-105b` · `POST /v2/chat/completions` | Selects tools, interprets their results and writes the answer. |
| Sarvam Translate | `sarvam-translate:v1` · `POST /translate` | Fallback for English text after direct generation or rendering fails. |
| Bulbul | `bulbul:v3` · `POST /text-to-speech/stream` | Streams the final reply as MP3 using the `shubh` voice and the selected language code. |

```mermaid
flowchart TD
    M[Menu.docx] --> N[Document AI import] --> O[Dish notes] --> L
    A[Microphone] --> B[Saaras v4]
    B --> C[Transcript and language]
    T[Typed message] --> C
    C --> D{Live conversation?}
    D -->|Ordinary live text| E[Sarvam 105B]
    D -->|Mock, direct controls, safety or confirmation| F[Server checks]
    E -->|Lookups| L[Menu, recommendation, quote or cart]
    L -->|Tool results| E
    E -->|Draft or staff request| F
    E -->|Direct native reply| G[Language checks]
    F -->|Confirmed reservation| K[Staff queue and TV]
    F --> R[105B renders kitchen message] --> G
    G -->|English fallback needed| H[Sarvam Translate]
    H --> I[Validate script and numbers]
    I -->|Valid| J[Reply in the conversation]
    I -->|Invalid| Q[Text only]
    G -->|Target language| J
    J --> P[Bulbul v3 streamed speech]
```

The Express backend calls Sarvam and keeps the API key out of browser code. DineFlow binds each session to a seat, validates proposed changes against the menu, calculates prices and checks availability. The model cannot set a price, change the table or directly submit an order.

**Language switching.** The app uses speech detection results, the writing system, the model’s interpretation and session context to choose the reply language. It is configured for English, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia. Mixed-language examples include Hinglish, Tanglish and Telugu-English. The physical menu and TVs stay in English.

**Fallbacks.** See the live query flow above. Language validation checks scripts and numbers. It cannot guarantee the meaning of a response.

**Audio and privacy.** A browser AudioWorklet detects speech and silence. The app sends short WAV turns, pauses listening during playback and offers mute, retry, end and close controls. Ending a session stops microphone tracks and cancels pending requests. DineFlow does not save raw recordings. Live calls send audio, conversation context and relevant menu data to Sarvam and may incur charges.

## Dining room and controls

The scene includes terracotta walls with folk-art borders, an open kitchen, tandoor, steel utensils, a woven charpai, wooden tables, hanging bulbs and a roadside highway at golden hour.

| Control | Action |
| --- | --- |
| **W A S D** and mouse | Walk and look around. Static collision checks keep the player grounded and let them slide along obstacles. |
| **E** / **Space** | Sit near a seat / stand up. The seated camera starts facing the QR stand and kitchen. |
| **Left click** | Scan a visible QR code for the current table while seated. |
| **Esc** | Cancel scanning, close the waiter or pause exploration. Click **Resume** if prompted. |
| **F3** | Toggle FPS, triangle count, draw calls, geometries and textures. |
| **Low quality** | Reduce render resolution from the welcome or pause screen. |

| Seat | Order destination |
| --- | --- |
| Charpai and low table | Table 01 → TV 01 |
| Either chair at the dining table | Table 02 → TV 02 |

Three.js uses shared geometry, instancing, generated textures, simulated contact shadows and a capped pixel ratio. The camera-mounted phone reuses the QR texture instead of rendering the scene a second time. The target is 30 FPS or better at 720p on integrated graphics. Use F3 to check performance on your machine.

## Menu and conversation features

[The menu configuration](shared/menu.js) supplies the 12 dishes and prices used by the board, waiter and order calculations.

| Category | Dishes |
| --- | --- |
| Main course | Dal Makhani ₹180 · Paneer Butter Masala ₹220 · Kadai Paneer ₹210 · Chole Masala ₹160 |
| Indian breads | Tandoori Roti ₹20 · Butter Naan ₹50 · Lachha Paratha ₹60 |
| Rice | Jeera Rice ₹120 · Veg Biryani ₹180 |
| Beverages | Sweet Lassi ₹70 · Masala Chai ₹30 · Fresh Lime Soda ₹50 |

- **Browse mid-order.** “What do you have?” lists the available menu by category without removing draft items. “What rice dishes do you have?” narrows the list. Follow up with “two of the second one.”
- **Compare and recommend.** Ask about heat, flavour, texture, pairings or ingredients. Suggestions can account for taste, budget, group size, time, dietary preferences, disliked ingredients and stock. Without verified serving sizes, a combination is a price example, not a portion guarantee.
- **Correct the draft.** Add or remove dishes, change quantities, request a listed customization, review the total, or cancel before submission. Closing the assistant discards the unconfirmed draft. A new conversation starts with fresh preferences.
- **Handle shortages.** The waiter checks portions and can offer available alternatives. The customer chooses whether to substitute. Relevant stock or preparation changes require another review before submission.
- **Request help.** Complaints, questions requiring staff verification and requests to speak with the kitchen can create service tickets.

## Refresh the menu

[Document AI](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) processed six pages of Menu.docx. Twelve dishes matched the active catalog. Masala Dosa and Filter Coffee are demo examples and remain outside the orderable menu.

The checked-in notes support normal startup. The original Menu.docx is kept locally. For an optional refresh, place a compatible Menu.docx in the repository root and run the following with a configured API key. The import sends the document to Sarvam and may use credits. Normal conversations reuse the saved notes.

```powershell
node --env-file=.env server/import-menu.mjs Menu.docx
node tests/unit/menu-test.mjs
```

Review [the generated notes](server/data/menu-notes.json) against the source before restarting the server. Keep the current detail layout with separate blocks for name, price, description, Typical preparation, Try it with and kitchen questions. The importer checks catalog coverage, prices and pairing targets before replacing the cache.

Ask “How is Dal Makhani prepared?” or “What goes well with Dal Makhani?” Staff recipe entries take priority. The waiter uses typical descriptions and preparation notes for missing fields and checks suggested pairings against stock. It calculates the price for one of each from the catalog. The document cannot certify allergens, ingredients or diet.

## Kitchen dashboard

Sign in at `/kitchen` with `KITCHEN_PASSWORD`. Sign out on shared computers. The password stays in page memory and is required for management requests.

1. **Manage inventory.** Edit one row at a time and save. A dish is orderable when **Available** is checked, **Paused** is clear and portions are positive. Starting inventory and prep times are simulated. Each accepted or preparing order adds three minutes to the estimate.
2. **Review tickets.** Submission reserves portions. Staff can advance **Order received → Accepted → Preparing → Ready → Served** or reject an eligible order to restore its portions. Duplicate submissions and silent replacement of active orders are blocked.
3. **Watch the TVs.** Only confirmed orders appear, with item quantities, total and status. The visible dining tab polls every 1.5 seconds. The latest ticket remains visible across page reloads until a new eligible order replaces it or the server restarts.
4. **Maintain recipes.** Open **Recipe** to edit verified data as JSON. Fields include `regionalNames`, `description`, `ingredients`, `method`, `flavour`, `spiceLevel` (1–5), `texture`, `sweetness`, `richness`, `diet`, `allergens`, `pairings`, `servingSize` (people per portion), `customizations`, `tags` and `crossContact`.

**Recipe and allergy limits.** Empty recipe fields mean unknown. The waiter can explain typical flavours when restaurant-specific information is missing. Those descriptions do not establish ingredients, dietary suitability or allergen safety. A detected allergy blocks ordering and raises a staff request. Staff must handle it in person. Closing the ticket does not certify safety or release the original blocked order.

**Prototype limits.** One Node.js process holds stock, recipe edits, orders, requests and sessions in memory. Restarting resets them. Inactive sessions expire after 30 minutes. Seat selection identifies a simulated table, not a person. Keep this prototype local. It has no public diner authentication, billing abuse protection, payment processing or persistent database.

## Earlier architecture diagrams

These diagrams describe the previous rules-first version. See the [live query flow](#live-query-flow) for current behavior.

[Single-page pipeline diagram](docs/DineFlow-Pipeline.svg) · [Printable PDF](docs/DineFlow-Pipeline.pdf). Follow the numbered steps and labeled arrows from seat selection through confirmation and staff updates. Orange modules show optional services and fallback paths.

[Open the diagram](docs/DineFlow-LLD.html) or [read the three-page PDF](docs/DineFlow-LLD.pdf). Follow a diner turn, the waiter’s decision process and the kitchen lifecycle. Both files open offline. Run `npm.cmd test` from the application directory to check the underlying behavior.

## Code map

| Area | Entry point |
| --- | --- |
| Diner controls, microphone and TV | [Browser guide](src/README.md) |
| API, waiter logic and message handling | [Server guide](server/README.md) |
| Prices and cart changes | [Menu](shared/menu.js) and [order rules](shared/orders.js) |
| Stock reservation and release | [Kitchen lifecycle](server/domain/kitchen.js) and [portion changes](server/domain/inventory.js) |
| Staff dashboard | [Kitchen page](public/kitchen.html), [polling and tickets](public/staff/dashboard.js), [inventory editor](public/staff/inventory.js) |
| Verification and optional live scripts | [Test guide](tests/README.md) |

## Tests

Use Node.js 22.24 or newer and install Microsoft Edge for the browser suite. Keep port 5197 free. The [inventory tests](tests/unit/inventory-test.mjs) cover retries, stale edits and rejection. The [Edge workflow](tests/browser/integration.mjs) verifies 12 → 7 → 10 Butter Naan portions across two tables while preserving an unrelated unsaved edit.

Run `npm.cmd run check` from this directory. The latest offline run passed all 27 tests, the production build and the isolated Edge workflow with a virtual microphone. The tests use simulated Sarvam responses. See the [remaining live checks](docs/DineFlow-Checklist.md#8-remaining-live-checks) for transcription, multilingual quality, latency and cost checks.

For recorded voice results from earlier builds, see [the previous voice report](VOICE-RESULTS.md).

## Conversation examples

### Numbered meal follow-ups

In live mode, a successful Sarvam recommend call with meal=true and matching meals displays kitchen-ranked options. In the same session, type “இதுல எனக்கு combo 1 குடு.” or “Add combo 1” to add the displayed portions to the existing draft. Check the new total before confirming. For a ₹270 draft plus a ₹340 combo, expect ₹610. A selection consumes the list. Ask again after restarting or changing sessions. Free-form suggestions and mock mode do not create this list. The live chat receives up to six prior exchanges. No new settings are required.

Run npm.cmd test in the repository root for simulated provider coverage. Verify live speech and tool selection separately.

### Spoken prices and portions

Recommendations omit single counts. Order readbacks keep every count without a multiplication sign. The speech endpoint expands ₹ prices into Tamil words below ₹1,000 and English words below ₹10,00,000. Other amounts use digits with a currency word. No new settings are needed. Run npm.cmd test in the repository root to check simulated speech requests. For a live check, compare the spoken prices of two different combos with the screen.

### Spicy combo checks

A spicy meal requires a spicy main. A spicy side alone does not qualify. Staff heat ratings take priority over typical taste descriptions. In live mode, try “எனக்கு காரமா ஒரு combo recommend பண்ணு”, then “recommend another combo”, then “mild combo please”. Simple spicy combo requests use kitchen ranking directly. For more complex requests Sarvam supplies constraints. Heat preferences carry over in the same session until changed. No match clears the previous numbered list. No setup changes. Run npm.cmd test in the repository root to check selection, follow-ups and unavailable mains.


### Hosted voice verification

Check [production mode](https://dineflow-pi.vercel.app/api/mode) for `{"mock":false}`. A synthetic Tamil question about one Butter Naan passed transcription, received a ₹50 answer and produced decodable non-silent speech. Staff authentication passed. Test physical microphone permissions and speaker output on the target device.

## Public demo credit limit

The Vercel API reserves up to ₹20 in estimated Sarvam usage per public IP, cumulatively from rollout. There is no scheduled reset. Shared networks share a budget and a different IP gets another budget. This does not limit total account spend. Local Vite and standalone Express are unchanged.

Connect a private Vercel Blob store (BLOB_READ_WRITE_TOKEN) and set a stable random DINEFLOW_BUDGET_SECRET in production before deploying. Keep both server-only. The ledger stores an HMAC-derived filename and an integer counter. Changing the secret or replacing the store starts new counters. Requests rely on Vercel’s x-vercel-forwarded-for header. Unavailable storage or identity blocks paid calls. Conditional writes protect concurrent updates.

Estimates follow [Sarvam pay-as-you-go rates](https://www.sarvam.ai/api-pricing) in server/http/budget.js. Bulbul costs ₹3 per thousand characters, Translate ₹2, and Saaras ₹0.49/min rounded up to whole seconds using the app’s 16 kHz mono PCM WAV. Chat reserves ₹10/million estimated input tokens (serialized bytes plus 1024) and ₹25/million maximum output tokens. Reservations include failed provider calls and may run out early. This is not invoice reconciliation. Recheck rates when models change.

Run npm.cmd test for boundary, concurrency, malformed audio and storage failure tests. After deploying, check two consecutive spoken replies from one IP. A request exceeding the remaining allowance returns HTTP 429 before contacting Sarvam.
