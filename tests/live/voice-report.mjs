import {readFileSync,writeFileSync} from 'node:fs'
import {examples} from './voice-cases.mjs'
const read=file=>readFileSync(file,'utf8').trim().split('\n').map(JSON.parse)
const inputs=read('voice-inputs.log')
const latest=new Map(inputs.map(x=>[x.key,x]))
const audio=new Set(read('voice-playback.log').filter(x=>x.bytes>500).map(x=>x.key))
const records=read('voice-runs.log').slice(-180)
const languages={hi:'Hindi',te:'Telugu',kn:'Kannada',ml:'Malayalam',mr:'Marathi',bn:'Bengali',gu:'Gujarati',pa:'Punjabi',od:'Odia'}
const codes=Object.keys(languages)
const turns=records.flatMap(x=>x.log)
const replies=new Set(turns.map(t=>JSON.stringify([t[3],t[2]])))
if(records.length!==180||records.some(x=>!x.ok)||[...replies].some(k=>!audio.has(k)))throw Error('Complete the matrix and playback checks first')
let report=['# Voice tests across nine Indian languages','',
'All 180 cases passed on the final replay. This is a regression result after fixes and retries. It does not measure first-attempt recognition accuracy.','',
'The tests used '+latest.size+' distinct prompt keys across '+turns.length+' turns. Repeated turns reused recorded transcripts. Bulbul returned MP3 data for all '+replies.size+' distinct language and reply combinations. The tests checked conversation state, server answers, language selection, translation availability and audio generation. They did not assess pronunciation or every translation by ear.','',
'**A** means the original automatic transcript was used. **H** means a language hint was used on at least one turn. **R** means at least one prompt was rephrased and recorded again with a hint. Every cell is a passing case.','',
'| Case | '+Object.values(languages).join(' | ')+' |','| --- |'+' --- |'.repeat(codes.length)]
let stats={A:0,H:0,R:0}
for(const [j,example] of examples.entries()){
 const cells=codes.map(code=>{
 const row=records.find(x=>x.n===j+1&&x.l===code)
 if(!row)throw Error('Missing case')
 const keys=example.split('|').map((q,i)=>(j===13&&i?'en':code)+':'+q)
 if(j===18)keys.push(code+':Yes, send my order')
 const original=keys.map(k=>latest.get(k))
 const status=original.some(t=>t.rephrased)?'R':original.some(t=>t.hinted)?'H':'A'
 stats[status]++
 return status
 })
 report.push('| '+(j+1)+' · '+example.split('|')[0]+' | '+cells.join(' | ')+' |')
}
console.log(stats,replies.size)
report.push('','Across the matrix, '+stats.A+' cases used the original automatic transcripts, '+stats.H+' used language hints without rewording, and '+stats.R+' used rephrased recordings. A shared prompt can affect several cases.','',
'## What changed','',
'- Mic language defaults to auto-detection. Select a language before speaking if short commands are misheard.',
'- The waiter recognizes mixed-script dish names, comparisons, quantities, substitutions, unavailable items and explicit confirmations. It asks for clarification when a reference is ambiguous.',
'- A Kannada budget was heard as ₹200 instead of ₹250. Saying the amount in words resolved the recording. Check the displayed transcript and cart before confirming.','',
'## Test setup','',
'Bulbul generated each guest prompt. Saaras transcribed the audio. The tests passed these transcripts to isolated kitchens and reused cached Sarvam responses on replay. TC14 switches to English. TC15 inserts 900 ms of silence and separately exercises the speech gate. TC19 runs two concurrent sessions with spoken confirmations. No test order went to the running kitchen.','',
'## Repeat locally','',
'Start the app at http://127.0.0.1:5173 with a configured .env. The following commands use live API credits on cache misses. The input script resumes from voice-inputs.log, the matrix reads the latest transcript for each key and voice-api.log caches API responses. Run the full matrix immediately before playback and reporting.','',
'```powershell','node --env-file=.env tests/live/voice-inputs.mjs','node --env-file=.env tests/live/voice-retry.mjs','node --env-file=.env tests/live/voice-rephrase.mjs','node --env-file=.env tests/live/voice-matrix.mjs','node tests/live/voice-playback.mjs','node tests/live/voice-report.mjs','```','',
'The log files contain synthetic prompts, transcripts, responses and audio sizes. No raw recordings or keys are needed in the report.')
writeFileSync('VOICE-RESULTS.md',report.join('\n')+'\n')
