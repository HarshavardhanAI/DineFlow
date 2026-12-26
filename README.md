# DineFlow

Use Node 22.24 or newer. Run npm.cmd ci for a fresh checkout, then npm.cmd run dev. Open the printed localhost URL in Edge or Chrome. For the built app run npm.cmd run build and npm.cmd start, then open http://127.0.0.1:4173. Keep the server local. This demo has no public deployment authentication or billing controls.

## Test without a key

Click Enter Dhaba. Walk with WASD. Press E beside a seat. Aim the mouse down at the QR and left-click when prompted. Escape cancels. Use Space to stand. Click Resume if the browser requires another gesture after the assistant closes.

Development mock mode is text and menu controls only. Try “3 Butter Naan, 1 Dal Makhani, 1 Sweet Lassi”. Use + and − to adjust. Review the ₹400 total and choose Confirm order. Orders remain on their respective TVs until reload. Active orders cannot be replaced. Reload to reset the simulation.

## Live voice

Set SARVAM_API_KEY in the local .env, save and restart Node. Never paste a key in frontend code. Use the Enable mic button and allow microphone access. Audio turns, recent conversation and draft items go through the local Express API to Sarvam. Paid usage may apply. The app does not save recordings. Mute disables capture, End or Escape stops tracks. Speak clearly and pause between turns. Use “yes” or “हाँ” after review or the explicit confirmation button.

Speech detection runs in an AudioWorklet. The server sends short WAV turns to Saaras v4 in codemix mode, requests structured JSON from Sarvam 105B and streams Bulbul v3 MP3 responses. Speech recognition and conversational reasoning are cloud services. Change the language allowlist in server/api.js, prompt in server/prompt.js and review language in src/orders.js for additional languages.

## Checks

Run node test.mjs and node flow.mjs individually against the Vite server on port 5173 in mock mode with Edge installed. The latter drives all seats and records screenshots. node audio-test.mjs uses Chromium fake media. These checks do not validate a live Sarvam account or physical microphone.

