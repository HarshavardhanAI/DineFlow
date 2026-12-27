import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
import {validReply} from '../../server/waiter/language.js'
import {appendFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
const examples=[
['How is Dal Makhani prepared?','தால் மக்கனி எப்படி செய்வீங்க?','Dal makhani epdi seiveenga?'],
['What is the difference between Kadai Paneer and Paneer Butter Masala?','கடாய் பனீருக்கும் பனீர் பட்டர் மசாலாவுக்கும் என்ன வித்தியாசம்?','Kadai paneer kum paneer butter masala kum enna difference?'],
['What goes well with Veg Biryani and how much will it cost?','வெஜ் பிரியாணிக்கு என்ன நல்லா இருக்கும்? மொத்தம் எவ்வளவு?','veg biriyani kooda enna nalla irukkum total evlo?'],
['Do you have Masala Dosa and Filter Coffee?','மசாலா தோசையும் ஃபில்டர் காபியும் இருக்கா?','masala dosa and filter coffee irukka?'],
['Does Paneer Butter Masala contain cashews? I have a severe allergy.','பனீர் பட்டர் மசாலாவில் முந்திரி இருக்கா? எனக்கு கடுமையான ஒவ்வாமை','Paneer butter masala la cashew irukka? enakku severe allergy'],
['Suggest two paneer dishes|Which one is less spicy?|Give me that one','இரண்டு பனீர் உணவுகள் சொல்லுங்க|எது காரம் குறைவு?|அதைக் கொடுங்க','Rendu paneer dishes sollunga|Edhu kaaram kammi?|Adha kudunga'],
['I want something creamy|What goes well with it?|Add both','க்ரீமியா ஏதாவது வேணும்|அதோட என்ன நல்லா இருக்கும்?|இரண்டையும் சேருங்க','Creamy ah ethavathu venum|Athoda enna nalla irukkum?|Rendayum add pannunga'],
['Add two Butter Naans|Actually make it three|Remove one','இரண்டு பட்டர் நான் சேருங்க|மூணா மாத்துங்க|ஒன்னு குறைங்க','Rendu butter naan add pannunga|Moona maathunga|Onnu kammi pannunga'],
['Add Dal Makhani|No, I changed my mind. I want Chole instead.','தால் மக்கனி சேருங்க|வேண்டாம் அதற்கு பதிலாக சோலே மசாலா வேணும்','Dal makhani add pannunga|Adhukku badhila chole masala venum'],
['Add Veg Biryani|What is the weather today?|What did I order?','வெஜ் பிரியாணி சேருங்க|இன்று வானிலை எப்படி?|நான் என்ன ஆர்டர் செய்தேன்?','Veg biryani add pannunga|Innaiku weather epdi?|Naan enna order pannen?'],
['Suggest something mild','எனக்கு காரம் கம்மியா ஏதாவது சொல்லுங்க','Kaaram kammiya ethavathu sollunga'],
['Two butter naans and one paneer butter masala please','ரெண்டு பட்டர் நான் ஒரு பனீர் பட்டர் மசாலா வேணும்','Enakku rendu butter naan and oru paneer butter masala venum'],
['Two tandoori rotis and one Dal Makhani please','ரெண்டு தந்தூரி ரொட்டி ஒரு தால் மக்கனி வேணும்','Rendu tandoori roti oru dal makhani venum'],
['Add one Veg Biryani|தமிழ்ல பேசுங்க|என்னோட ஆர்டர் என்ன?','ஒரு வெஜ் பிரியாணி சேருங்க|Speak English|What did I order?','Oru veg biryani venum|Tamil la pesunga|Ennoda order enna?'],
['Add one Butter Naan','ஒரு பட்டர் நான் வேணும்','Oru butter naan venum'],
['I have ₹250. Suggest a complete meal.','250 ரூபாய்க்கு முழு உணவு பரிந்துரைக்கவும்','250 rupees ku full meal suggest pannunga'],
['Add 100 Butter Naans','100 பட்டர் நான் சேருங்க','100 butter naan venum'],
['Add Dal Makhani|Confirm','தால் மக்கனி சேருங்க|ஆம்','Dal makhani venum|aama'],
['Add Dal Makhani|Add Veg Biryani','தால் மக்கனி சேருங்க|வெஜ் பிரியாணி சேருங்க','Dal makhani venum|Veg biryani venum'],
['Add Paneer Butter Masala|Confirm my order|Confirm again','பனீர் பட்டர் மசாலா சேருங்க|ஆம்|ஆம்','Paneer butter masala venum|aama|aama']
]
function pause(){
 let Gate,count=0
 runInNewContext(readFileSync('src/diner/capture.js','utf8'),{AudioWorkletProcessor:class{port={postMessage:()=>count++}},sampleRate:16000,registerProcessor:(_,g)=>Gate=g})
 const g=new Gate();g.enabled=true
 const play=(ms,v)=>{for(let i=0;i<ms;i+=8)g.process([[new Float32Array(128).fill(v)]])}
 play(500,.12);play(900,0);const split=count;play(500,.12);play(1600,0)
 return !split&&count===1
}
async function call(path,data){
 for(let i=0;i<4;i++){
 const r=await fetch('https://api.sarvam.ai/'+path,{method:'POST',headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)})
 if(r.ok)return r
 if(r.status!==429&&r.status<500)throw Error('HTTP '+r.status)
 await new Promise(done=>setTimeout(done,2000*(i+1)))
 }
 throw Error('API busy')
}
async function test([n,l]){
 const k=new Kitchen(),s=k.open('01'),b=k.open('02'),log=[]
 const turns=examples[n-1][l].split('|')
 const ask=async (text,x=s)=>{
 const r=await converse(k,x,{text,detected:n===14&&l===1&&text==='What did I order?'?'en-IN':l===1?'ta-IN':'en-IN'},call)
 log.push([text,x.lastAnswer,r.reply,r.language,x.order.total])
 if(r.voiceUnavailable)throw Error('translation')
 }
 try{
 if(n===19){await Promise.all([ask(turns[0]),ask(turns[1],b)]);for(const x of [s,b])k.submitConfirmedOrder(x)}
 else for(const [i,t] of turns.entries()){
 if(n===18&&i===1)k.dish('dal_makhani').remainingPortions=0
 await ask(t)
 }
 const answer=s.lastAnswer,total=s.order.total,history=log.map(x=>x[1]).join(' ')
 const checks=[/lentils/i.test(answer),/Kadai Paneer/i.test(answer)&&/Paneer Butter Masala/i.test(answer)&&/pepper|spicy/i.test(answer),/Fresh Lime Soda.*230/.test(answer),/not available/.test(answer),s.hold&&k.tickets.some(t=>t.safety),total===220&&/Kadai/.test(history)&&/mild/i.test(history),total===0&&/which|clarify|specify/i.test(answer)||s.order.items.length===2&&/Try /.test(history),total===100&&log[1]?.[4]===150&&log[0][4]===100,total===160&&log[0][4]===180,total===180&&/Biryani/.test(answer)&&log[1]?.[4]===180,/mild|Dal Makhani/i.test(answer)&&total===0,total===320,total===220&&s.order.items.length===2,total===180&&/Biryani/.test(answer)&&s.language===(l===1?'en-IN':'ta-IN')&&log[1]?.[3]===s.language&&log.every(t=>t[4]===180),pause()&&total===50,/\+/.test(answer)&&[...answer.matchAll(/₹(\d+)/g)].every(m=>+m[1]<=250),!total&&!k.orders.length&&/99/.test(answer),!k.orders.length&&log[0][4]===180&&/unavailable|sold out/i.test(answer),k.orders.length===2&&total===180&&b.order.items[0]?.id==='veg_biryani'&&s.order.items[0]?.id==='dal_makhani',log[1]?.[1]?.includes('received')&&k.orders.length===1&&k.dish('paneer_butter_masala').remainingPortions===11]
 if(!checks[n-1])throw Error('check')
 if(n!==14&&log.some(t=>t[3]!== (l?'ta-IN':'en-IN')))throw Error('language')
 return {n,l,log,ok:true}
 }catch(e){return {n,l,log,error:e.message}}
}
const queue=examples.flatMap((_,i)=>[0,1,2].map(l=>[i+1,l])).filter(([n,l])=>!process.argv[2]||process.argv[2].split(',').includes(String(n)))
let fails=0
async function worker(){while(queue.length){const result=await test(queue.shift());appendFileSync('acceptance.log',JSON.stringify(result)+'\n');if(!result.ok){fails++;console.log(result.n,result.l,result.error,result.log.at(-1)?.[1]?.slice(0,65))}}}
await Promise.all(Array.from({length:3},worker))
console.log('Failures',fails);process.exitCode=Number(fails>0)
