# DineFlow

**[Open the live 3D demo](https://dineflow-pi.vercel.app/)** · Desktop browser recommended. The public demo uses text-only mock ordering. The screenshots show the locally configured Sarvam waiter and staff dashboard.

DineFlow is a first-person 3D simulation of a Punjabi roadside dhaba. Walk in, sit on a charpai or chair, scan a table QR code with a virtual phone, and order by voice or text. Kitchen staff can manage stock and move the order from **Received** to **Served** while the diner follows its progress on a TV inside the scene.

[Quick start](#quick-start) · [Try an order](#try-an-order) · [Sarvam AI](#how-the-five-sarvam-products-work-together) · [Kitchen dashboard](#kitchen-dashboard) · [Tests](#tests)

## Current implementation

The waiter first handles supported menu questions, recommendations and order edits locally. The only chat model is Sarvam 105B. There is no parallel second-model request. With a live key, speech recognition, translation, speech playback and unresolved questions can still consume credits. Menu import is a separate paid action.

Try “Recommend dinner for 250 rupees”, “naan kooda saapda kaaram kammiya gravy suggest pannunga” or “I like a kick but nothing creamy. What would you pick?” The waiter checks available dishes and prices and leaves the cart unchanged until you choose.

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

The Vite build serves the dining room. [The Vercel function](api/index.js) routes API calls to Express. The public demo omits private credentials, so live speech and staff sign-in are disabled. In-memory sessions and orders can reset or differ across function instances. Use the local server for a shared kitchen demo. Before enabling paid voice calls for public traffic, add access controls and usage limits.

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

## How the five Sarvam products work together

**Check the running mode** by opening [the local mode endpoint](http://localhost:5173/api/mode) while the development server is running. `{"mock":true}` means text-only simulation. `{"mock":false}` means the server has a key configured. To check the four live conversation integrations, place a spoken order in a supported language other than English and check the transcript, cart changes, translated reply and audio playback.


| Product | Model and endpoint used by DineFlow | Role |
| --- | --- | --- |
| Document AI | `POST /doc-ai/v1/job/parse` | Parses Menu.docx once per refresh. The server looks up cached notes by dish ID. |
| Saaras | `saaras:v4` · `POST /speech-to-text` | Transcribes a spoken turn in `codemix` mode and returns the detected language. Typed messages skip this step. |
| Sarvam 105B | `sarvam-105b` · `POST /v2/chat/completions` | Extracts intent, dish IDs, quantities, preferences and proposed order changes as JSON. Uses recent turns and previously offered dishes to resolve follow-ups. |
| Sarvam Translate | `sarvam-translate:v1` · `POST /translate` | Translates the server’s English response into the chosen language. English replies skip translation. |
| Bulbul | `bulbul:v3` · `POST /text-to-speech/stream` | Streams the final reply as MP3 using the `shubh` voice and the selected language code. |

```mermaid
flowchart TD
    M[Menu.docx] --> N[Document AI import] --> O[Dish notes] --> F
    A[Microphone] --> B[Saaras v4]
    B --> C[Transcript and language]
    T[Typed message] --> C
    C --> D{Can local rules handle the turn?}
    D -->|No| E[Sarvam 105B structured intent]
    D -->|Yes| F[DineFlow order and kitchen checks]
    E --> F
    F -->|Explicit confirmation and successful reservation| K[Staff queue and table TV]
    F --> G[English reply with checked values]
    G -->|Other language| H[Sarvam Translate]
    H --> I[Validate script and numbers]
    I -->|Valid| J[Reply in the conversation]
    G -->|English| J
    J --> L[Bulbul v3 streamed speech]
```

The Express backend calls Sarvam and keeps the API key out of browser code. DineFlow binds each session to a seat, validates proposed changes against the menu, calculates prices and checks availability. The model cannot set a price, change the table or directly submit an order.

**Language switching.** The app uses speech detection results, the writing system, the model’s interpretation and session context to choose the reply language. It is configured for English, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia. Mixed-language examples include Hinglish, Tanglish and Telugu-English. The physical menu and TVs stay in English.

**Fallbacks.** If translation fails or changes the numbers, the server asks Sarvam 105B to render the reply and checks it again. If neither version passes, the app displays the English text without reading it in the wrong voice. Script and number checks cannot guarantee the meaning of a translation.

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

After editing the root Menu.docx, run the following from DineFlow with a configured API key. The import sends the document to Sarvam and may use credits. Normal conversations reuse the saved notes.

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

## Code map

| Area | Entry point |
| --- | --- |
| Diner controls, microphone and TV | [Browser guide](src/README.md) |
| API, waiter logic and message handling | [Server guide](server/README.md) |
| Prices and cart changes | [Menu](shared/menu.js) and [order rules](shared/orders.js) |
| Staff dashboard | [Kitchen page](public/kitchen.html) |
| Verification and optional live scripts | [Test guide](tests/README.md) |

## Tests

Run `npm.cmd run check` from this directory. The current offline check passed nine test entries, the production build and the isolated Edge workflow. It used a fake Sarvam transport and a virtual microphone. Live recognition, synthesis and translation quality were not retested.

For recorded voice results from earlier builds, see [the previous voice report](VOICE-RESULTS.md).
