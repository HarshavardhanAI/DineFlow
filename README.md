# DineFlow

Use Node 22.24 or newer. Run npm.cmd ci in a fresh checkout. Copy .env.example to .env and set KITCHEN_PASSWORD to a long unique password. Leave SARVAM_API_KEY empty for development mock mode. Never publish .env.

Run npm.cmd run dev and open the printed localhost URL. For a production build use npm.cmd run build and npm.cmd start, then visit http://127.0.0.1:4173. Use one server for both staff and diners. Keep this single-process prototype local. There is no public deployment authentication for diners or billing abuse protection.

## Dining

Click Enter Dhaba, walk with WASD, press E beside a seat and aim down at the QR. Left-click to scan. Escape cancels, Space stands up. Click Resume if the browser requires another gesture. The charpai belongs to Table 01 and both chairs belong to Table 02.

Development mock mode uses simple text rules and menu controls. Try “meal under ₹300”, “How long for Dal Makhani?” or “3 Butter Naan, 1 Dal Makhani, 1 Sweet Lassi”. Check the ₹400 total and estimated minutes. Use + and − to adjust, then explicitly confirm. A confirmed order stays on its TV across reloads until the server restarts or a later order replaces a served or rejected order. Scan again to contact staff. Preference history ends when the assistant closes. Inactive server sessions expire after 30 minutes.

## Staff

Open /kitchen on the same server. Sign in with KITCHEN_PASSWORD from .env. Sign out on shared computers. The password stays in page memory and management requests require it. The backend disables staff access if the password is blank.

All starting stock and preparation times are simulated. Edit one row at a time. Available must be checked, Paused unchecked and portions positive to sell a dish. Simulated workload adds three minutes per accepted or preparing ticket. Submission reserves portions. Reject restores them. Otherwise advance Accept → Preparing → Ready → Served. Customer TVs poll every 1.5 seconds. Inventory changes force a fresh order review when relevant.

Recipe opens a JSON editor. Only enter restaurant-verified details. Use arrays of strings for flavours, diet, ingredients, allergens, tags, customizations and pairings. Use spiceLevel 1–5 and servingSize as people per portion. Other fields include description, method, sweetness, richness, texture, crossContact and regionalNames. Empty lists and null mean unknown. No restaurant recipes were supplied. Budget combinations without serving data are price examples only. Preferences can be tested with staff-entered data. A declared allergy blocks submission, creates a staff ticket and requires in-person handling. Marking a ticket handled never certifies a dish as safe or releases the original order. Staff must handle that order directly.

Orders, stock, recipe edits, support requests and session data are held in memory only. Restarting the server resets them. No database or customer identity system is included. Seat selection binds a session to a table in the simulation and does not prove physical presence.

## Voice

Set SARVAM_API_KEY in .env and restart. Enable mic and grant permission. Speech turns, recent conversation and relevant menu details are processed by Sarvam and usage can incur charges. AudioWorklet detects silence. The application does not save raw recordings. Mute disables capture and End stops tracks.

Saaras v4 handles code-mixed audio, Sarvam 105B extracts structured intents and renders multilingual replies, and Bulbul v3 streams MP3. Server validation controls quantities, totals, allergy holds, kitchen transitions and confirmation. Supported language codes are in server/prompt.js. If translation fails validation, the original English message is used. Speech and model output require human verification. Development mock mode is not a multilingual model.

## Checks

Run node kitchen-test.mjs for service tests and stubbed language routing. Run node integration.mjs for an isolated Vite instance on 5197 using mock mode, a temporary staff password and headless Edge. Run node test.mjs and node audio-test.mjs against an empty development server on 5173 for navigation and virtual microphone tests. No live speech services are exercised by these checks.

