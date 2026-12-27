> Historical run before the code restructure. See [current offline checks](tests/README.md).

# Voice tests across nine Indian languages

All 180 cases passed on the final replay. This is a regression result after fixes and retries. It does not measure first-attempt recognition accuracy.

The tests used 263 distinct prompt keys across 333 turns. Repeated turns reused recorded transcripts. Bulbul returned MP3 data for all 219 distinct language and reply combinations. The tests checked conversation state, server answers, language selection, translation availability and audio generation. They did not assess pronunciation or every translation by ear.

**A** means the original automatic transcript was used. **H** means a language hint was used on at least one turn. **R** means at least one prompt was rephrased and recorded again with a hint. Every cell is a passing case.

| Case | Hindi | Telugu | Kannada | Malayalam | Marathi | Bengali | Gujarati | Punjabi | Odia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 · How is Dal Makhani prepared? | A | A | A | A | A | A | A | A | A |
| 2 · What is the difference between Kadai Paneer and Paneer Butter Masala? | A | A | A | A | A | A | A | A | A |
| 3 · What goes well with Veg Biryani and how much will it cost? | A | A | A | A | A | A | A | A | A |
| 4 · Do you have Masala Dosa and Filter Coffee? | A | A | A | H | A | A | A | A | A |
| 5 · Does Paneer Butter Masala contain cashews? I have a severe allergy. | A | A | A | A | A | A | A | A | A |
| 6 · Suggest two paneer dishes | A | A | A | A | A | A | A | R | A |
| 7 · I want something creamy | A | H | A | A | A | A | A | A | A |
| 8 · Add two Butter Naans | A | A | A | A | H | A | H | H | A |
| 9 · Add Dal Makhani | A | A | A | A | A | H | A | A | R |
| 10 · Add Veg Biryani | A | A | A | H | R | A | A | H | R |
| 11 · Suggest something mild | A | A | A | A | A | A | A | A | A |
| 12 · Two butter naans and one paneer butter masala please | A | A | A | A | A | A | A | A | A |
| 13 · Two tandoori rotis and one Dal Makhani please | A | A | A | A | A | A | A | A | A |
| 14 · Add one Veg Biryani | A | A | A | A | A | A | A | A | A |
| 15 · Add one Butter Naan | H | A | R | A | H | A | A | R | A |
| 16 · I have ₹250. Suggest a complete meal. | A | A | R | A | A | A | A | A | A |
| 17 · Add 100 Butter Naans | A | A | A | A | A | A | A | A | R |
| 18 · Add Dal Makhani | A | A | A | A | A | H | A | H | R |
| 19 · Add Dal Makhani | A | A | A | H | R | H | A | H | R |
| 20 · Add Paneer Butter Masala | A | A | H | A | H | A | H | H | A |

Across the matrix, 150 cases used the original automatic transcripts, 19 used language hints without rewording, and 11 used rephrased recordings. A shared prompt can affect several cases.

## What changed

- Mic language defaults to auto-detection. Select a language before speaking if short commands are misheard.
- The waiter recognizes mixed-script dish names, comparisons, quantities, substitutions, unavailable items and explicit confirmations. It asks for clarification when a reference is ambiguous.
- A Kannada budget was heard as ₹200 instead of ₹250. Saying the amount in words resolved the recording. Check the displayed transcript and cart before confirming.

## Test setup

Bulbul generated each guest prompt. Saaras transcribed the audio. The tests passed these transcripts to isolated kitchens and reused cached Sarvam responses on replay. TC14 switches to English. TC15 inserts 900 ms of silence and separately exercises the speech gate. TC19 runs two concurrent sessions with spoken confirmations. No test order went to the running kitchen.

## Repeat locally

Start the app at http://127.0.0.1:5173 with a configured .env. The following commands use live API credits on cache misses. The input script resumes from voice-inputs.log, the matrix reads the latest transcript for each key and voice-api.log caches API responses. Run the full matrix immediately before playback and reporting.

```powershell
node --env-file=.env tests/live/voice-inputs.mjs
node --env-file=.env tests/live/voice-retry.mjs
node --env-file=.env tests/live/voice-rephrase.mjs
node --env-file=.env tests/live/voice-matrix.mjs
node tests/live/voice-playback.mjs
node tests/live/voice-report.mjs
```

The log files contain synthetic prompts, transcripts, responses and audio sizes. No raw recordings or keys are needed in the report.
