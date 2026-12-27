import {chromium} from 'playwright-core'
import {appendFileSync,existsSync,readFileSync} from 'node:fs'
import {examples} from './voice-cases.mjs'
async function call(path,data){
 for(let i=0;i<4;i++){
 const r=await fetch('https://api.sarvam.ai/'+path,{method:'POST',headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)})
 if(r.ok)return r
 if(r.status!==429&&r.status<500)throw Error('HTTP '+r.status)
 await new Promise(done=>setTimeout(done,2000*(i+1)))
 }
 throw Error('API busy')
}

const file='voice-inputs.log'
const recorded=new Map((existsSync(file)?readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[]).map(x=>[x.key,x]))
const browser=await chromium.launch({channel:'msedge'})
const queue=[]
const replacements=process.argv[2]?JSON.parse(process.argv[2]):null
const hinted=Boolean(replacements)
for(const [j,example] of examples.entries())for(const code of 'hi te kn ml mr bn gu pa od'.split(' ')){
 for(const [i,en] of example.split('|').entries()){
 const lang=j===13&&i>0?'en':code
 const key=lang+':'+en
 if((hinted?Object.hasOwn(replacements,key):!recorded.has(key))&&!queue.some(x=>x.key===key))queue.push({key,code:lang,en,pause:j===14})
 }}
let errors=0
async function worker(){
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:5173/api/mode')
 while(queue.length){
 const task=queue.shift(),{key,code,en,pause}=task
 try{
 const text=replacements?.[key]||recorded.get(key)?.text||(code==='en'?en:(await (await call('translate',{input:en,model:'sarvam-translate:v1',source_language_code:'en-IN',target_language_code:code+'-IN'})).json()).translated_text)
 const heard=await p.evaluate(async ({text,code,pause,hinted})=>{
const post=async (route,data)=>{const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':data instanceof Blob?'audio/wav':'application/json'},body:data instanceof Blob?data:JSON.stringify(data)});if(!r.ok)throw Error(route+' '+r.status);return r}
const voice=await post('speak',{text,language:code+'-IN'})
const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await voice.arrayBuffer())
const wav=(parts,rate)=>{const a=parts[0],b=new ArrayBuffer(44+a.length*2),v=new DataView(b);for(const [offset,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])Array.from(str,(x,i)=>v.setUint8(offset+i,x.charCodeAt(0)));for(const [i,x] of [[4,b.byteLength-8],[16,16],[24,rate],[28,rate*2],[40,a.length*2]])v.setUint32(i,x,true);for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,x,true);a.forEach((x,i)=>v.setInt16(44+2*i,x*32767,true));return new Blob([b],{type:'audio/wav'})}
let samples=audio.getChannelData(0)
if(pause){const mid=Math.floor(samples.length/2),out=new Float32Array(samples.length+14400);out.set(samples.slice(0,mid));out.set(samples.slice(mid),mid+14400);samples=out}
const heard=await (await post(hinted?'listen?language='+code+'-IN':'listen',wav([samples],16000))).json()

return heard
},{text,code,pause,hinted})
if(!heard.transcript?.trim())throw Error('empty')
appendFileSync(file,JSON.stringify({key,text,...heard,hinted,rephrased:!!replacements?.[key]})+'\n')
if(queue.length%30===0)console.log(queue.length,'left')
}catch(e){if(!task.retry){task.retry=true;queue.push(task)}else{console.log(key,e.message.slice(0,65));errors++}}
 }
}
try{await Promise.all(Array.from({length:5},worker))}finally{await browser.close()}
console.log('Unrecorded',errors)
process.exitCode=Number(errors>0)
