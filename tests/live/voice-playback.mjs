import {readFileSync,appendFileSync,existsSync} from 'node:fs'
const read=f=>existsSync(f)?readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[]
const records=read('voice-runs.log').slice(-180)
if(records.length!==180||!records.every(r=>r.ok)||new Set(records.map(x=>x.l+x.n)).size!==180)throw Error('Run a passing full matrix first')
const prior=new Set(read('voice-playback.log').map(x=>x.key))
const replies=[...new Set(records.flatMap(r=>r.log.map(t=>JSON.stringify([t[3],t[2]]))))]
const queue=replies.filter(key=>!prior.has(key))
console.log(replies.length,'distinct replies,',queue.length,'to synthesize')
let failures=0
async function worker(){
 while(queue.length){
 const key=queue.shift(),[language,text]=JSON.parse(key)
 for(let i=0;i<3;i++){
 try{
 const res=await fetch('http://127.0.0.1:5173/api/speak',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language,text}),signal:AbortSignal.timeout(35000)})
 const bytes=(await res.arrayBuffer()).byteLength
 if(!res.ok||!res.headers.get('content-type')?.includes('audio/mpeg')||bytes<500)throw Error(res.status+' '+bytes)
 appendFileSync('voice-playback.log',JSON.stringify({key,bytes})+'\n')
 break
 }catch(e){if(i===2){console.log(language,e.message);failures++}else await new Promise(r=>setTimeout(r,3000*(i+1)))}
 }
 }
}
await Promise.all(Array.from({length:4},worker))
console.log('Failed replies',failures);process.exitCode=Number(failures>0)
