# Diner application

[main.js](main.js) assembles the scene and starts the render loop. [scene](scene/) owns the renderer, geometry, furniture and TV surfaces. [diner](diner/) handles movement, seats, the virtual phone, voice and kitchen polling. [orders.js](orders.js) holds browser state and re-exports the shared cart functions.

## Conversation controls

- Walk to a seat, press E and click the highlighted QR stand. The waiter opens a table session.
- Type, select a dish or enable the mic. Auto-detect allows switching languages. Select a mic language to bias recognition for short turns.
- [Audio capture](diner/capture.js) waits for 1.25 seconds of silence or an 18-second limit. [Audio playback](diner/audio.js) pauses listening while the waiter speaks.
- “Checking kitchen…” means a request is in flight. “Awaiting confirmation…” means no order has been submitted yet.
- “Unable to verify kitchen details. Retry.” retries the same request ID. “Order confirmed · Audio failed” means retrying playback will not resend the order.
- “Translation unavailable · Text only” displays the server response without speaking it in the wrong language.

The client uses [client.js](diner/client.js) for waiter requests and [sync.js](diner/sync.js) for display updates. The staff page has separate [HTML](../public/kitchen.html), [styles](../public/staff/dashboard.css) and [logic](../public/staff/dashboard.js).
