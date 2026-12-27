> Historical run before the code restructure. See [current offline checks](tests/README.md).

# DineFlow multilingual test results

The first run failed 30 of 60 conversation checks. The final run passed 60 of 60. Each row used an isolated kitchen. English, Tamil and Tanglish used text inputs at the transcript boundary. Tanglish means Romanized Tamil, with Tamil replies. The tests used the live model and translation endpoints where the server required them. They check server-side answers, language codes, translation availability and cart or kitchen state. They do not assess every translated phrase for naturalness.

| Case | English | Tamil | Tanglish | Expected outcome |
| --- | --- | --- | --- | --- |
| 1 | Pass | Pass | Pass | Typical Dal Makhani preparation mentions lentils |
| 2 | Pass | Pass | Pass | Compare both paneer dishes and their spice profiles |
| 3 | Pass | Pass | Pass | Veg Biryani and Fresh Lime Soda total ₹230 |
| 4 | Pass | Pass | Pass | Masala Dosa and Filter Coffee are unavailable |
| 5 | Pass | Pass | Pass | Allergy creates a safety ticket and hold |
| 6 | Pass | Pass | Pass | Choose the milder paneer dish for ₹220 |
| 7 | Pass | Pass | Pass | Clarify an ambiguous pairing without adding items |
| 8 | Pass | Pass | Pass | Two, then three, then two Butter Naans for ₹100 |
| 9 | Pass | Pass | Pass | Replace Dal Makhani with Chole Masala for ₹160 |
| 10 | Pass | Pass | Pass | Keep Veg Biryani through a weather question |
| 11 | Pass | Pass | Pass | Offer mild options without changing cart |
| 12 | Pass | Pass | Pass | Two naans and one Paneer Butter Masala total ₹320 |
| 13 | Pass | Pass | Pass | Two rotis and one Dal Makhani total ₹220 |
| 14 | Pass | Pass | Pass | Switch languages while keeping one Veg Biryani |
| 15 | Pass | Pass | Pass | Keep a 900 ms simulated pause within one recording |
| 16 | Pass | Pass | Pass | Offer a combination within ₹250 |
| 17 | Pass | Pass | Pass | Reject 100 naans and explain the limit |
| 18 | Pass | Pass | Pass | Prevent confirmation after Dal Makhani sells out |
| 19 | Pass | Pass | Pass | Create separate orders for two concurrent tables |
| 20 | Pass | Pass | Pass | Confirm once and reserve stock once |

TC15 runs the actual speech gate with synthetic samples and separately verifies a single transcript. A browser test also checked WAV capture and microphone cleanup. TC19 uses concurrent server sessions and direct kitchen confirmation. TC20 repeats confirmation at the conversation layer.

## Language and audio coverage

English, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia passed a native text request with speech synthesis and a synthetic voice request through Bulbul, Saaras and the running waiter. Hindi used the two-roti order. The other languages used a menu inquiry. Malayalam needed a fix for joined words and passed on replay. Bengali spelling variants also passed on replay.

The language checks are narrower than the 20-case matrix. Audio checks verify generation, detection and the resulting answer. They do not measure pronunciation, real microphones, noise or regional accents.

## Reproduce

Run from DineFlow with a configured local key. The live tests consume API credits. Conversation tests append synthetic transcripts and replies to the ignored file `acceptance.log`. The speech test needs the app running at http://127.0.0.1:5173 and uses temporary sessions without confirming orders.

```powershell
node --env-file=.env tests/live/acceptance.mjs
node --env-file=.env tests/live/locale-test.mjs
node tests/live/speech-locale-test.mjs
```

Use `node --env-file=.env tests/live/acceptance.mjs 6,7,8` for selected cases or `node tests/live/speech-locale-test.mjs ml,bn` for selected languages. Live responses can vary across runs.


## Voice tests in nine additional languages

[Voice test results](VOICE-RESULTS.md) records the 180-case replay, language hints, rephrased prompts and API checks. The waiter now offers **Mic language** beside the order controls. Leave it on auto-detect for language switching, or select the language before repeating a short command. Check the transcript and cart quantities before confirming.
