import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
import {readFileSync,appendFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {examples} from './voice-cases.mjs'
function pause(){
 let Gate,count=0
 runInNewContext(readFileSync('src/diner/capture.js','utf8'),{AudioWorkletProcessor:class{port={postMessage:()=>count++}},sampleRate:16000,registerProcessor:(_,g)=>Gate=g})
 const g=new Gate();g.enabled=true
 const play=(ms,v)=>{for(let i=0;i<ms;i+=8)g.process([[new Float32Array(128).fill(v)]])}
 play(500,.12);play(900,0);const split=count;play(500,.12);play(1600,0)
 return !split&&count===1
}
async function fetchLive(path,data){
 for(let i=0;i<4;i++){
 const r=await fetch('https://api.sarvam.ai/'+path,{method:'POST',headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)})
 if(r.ok)return r
 if(r.status!==429&&r.status<500)throw Error('HTTP '+r.status)
 await new Promise(done=>setTimeout(done,2000*(i+1)))
 }
 throw Error('API busy')
}

const read=f=>existsSync(f)?readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[]
const inputs=new Map(read('voice-inputs.log').map(x=>[x.key,x]))
const cache=new Map(read('voice-api.log').map(x=>[x.key,x.value]))
async function call(path,data){
 const key=createHash('sha256').update(JSON.stringify([path,data])).digest('hex')
 if(!cache.has(key)){
 const value=await (await fetchLive(path,data)).json()
 cache.set(key,value)
 appendFileSync('voice-api.log',JSON.stringify({key,value})+'\n')
 }
 return {json:async()=>cache.get(key)}
}
async function test([n,l]){
 const k=new Kitchen(),s=k.open('01'),b=k.open('02'),log=[]
 const turns=examples[n-1].split('|').map((q,i)=>inputs.get((n===14&&i?'en':l)+':'+q))
 const ask=async (heard,x=s)=>{
 const text=heard.transcript
 const r=await converse(k,x,{text,detected:heard.language},call)
 log.push([text,x.lastAnswer,r.reply,r.language,x.order.total])
 if(r.voiceUnavailable)throw Error('translation')
 }
 try{
 if(n===19){await Promise.all([ask(turns[0]),ask(turns[1],b)]);const send=inputs.get(l+':Yes, send my order');await Promise.all([ask(send,s),ask(send,b)])}
 else for(const [i,t] of turns.entries()){
 if(n===18&&i===1)k.dish('dal_makhani').remainingPortions=0
 await ask(t)
 }
 const answer=s.lastAnswer,total=s.order.total,history=log.map(x=>x[1]).join(' ')
 const checks=[/lentils/i.test(answer),/Kadai Paneer/i.test(answer)&&/Paneer Butter Masala/i.test(answer)&&/pepper|spicy/i.test(answer),/Fresh Lime Soda.*230/.test(answer),/not available/.test(answer),s.hold&&k.tickets.some(t=>t.safety),total===220&&/Kadai/.test(history)&&/mild/i.test(history),total===0&&/which|clarify|specify/i.test(answer)||s.order.items.length===2&&/Try /.test(history),total===100&&log[1]?.[4]===150,total===160,total===180&&/Biryani/.test(answer)&&log[1]?.[4]===180,/mild|Dal Makhani/i.test(answer)&&total===0,total===320,total===220&&s.order.items.length===2,total===180&&/Biryani/.test(answer)&&s.language==='en-IN'&&log[1]?.[3]==='en-IN'&&log[0][3]===l+'-IN',pause()&&total===50,/\+/.test(answer)&&[...answer.matchAll(/₹(\d+)/g)].every(m=>+m[1]<=250),!total&&!k.orders.length,!k.orders.length&&log[0][4]===180&&/unavailable|sold out/i.test(answer),k.orders.length===2&&total===180&&b.order.items[0]?.id==='veg_biryani'&&s.order.items[0]?.id==='dal_makhani',k.orders.length===1&&k.dish('paneer_butter_masala').remainingPortions===11]
 if(n===16&&s.prefs.budget!==250)throw Error('budget')
 if(n===4&&!/Masala Dosa and Filter Coffee/.test(answer))throw Error('missing dish')
 if(n===7&&!/creamy/.test(history))throw Error('taste')
 if(n===8&&log[0][4]!==100)throw Error('initial count')
 if(n===12&&!(s.order.items.some(x=>x.id==='butter_naan'&&x.quantity===2)&&s.order.items.some(x=>x.id==='paneer_butter_masala'&&x.quantity===1)))throw Error('naan quantity')
 if(n===13&&!s.order.items.some(x=>x.id==='tandoori_roti'&&x.quantity===2))throw Error('roti quantity')
 if(n===19&&(!s.receipt||!b.receipt||s.receipt.tableId===b.receipt.tableId||s.receipt.id===b.receipt.id))throw Error('ticket isolation')
 if(!checks[n-1]||n===20&&!log[1]?.[1]?.includes('received')||n===17&&!/99|only/.test(answer)||n===9&&log[0][4]!==180||n===14&&!log.every(t=>t[4]===180))throw Error('check')
 if(n!==14&&log.some(t=>t[3]!== l+'-IN'))throw Error('language')
 return {n,l,log,ok:true}
 }catch(e){return {n,l,log,error:e.message}}
}

const queue=examples.flatMap((_,i)=>'hi te kn ml mr bn gu pa od'.split(' ').map(l=>[i+1,l])).filter(([n,l])=>!process.argv[2]||process.argv[2].split(',').includes(String(n)))
let fails=0
async function worker(){while(queue.length){const result=await test(queue.shift());appendFileSync('voice-runs.log',JSON.stringify(result)+'\n');if(!result.ok){fails++;console.log(result.n,result.l,result.error)}}}
await Promise.all(Array.from({length:5},worker))
console.log('Failures',fails);process.exitCode=Number(fails>0)
