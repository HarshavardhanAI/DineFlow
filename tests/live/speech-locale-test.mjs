import {chromium} from 'playwright-core'
const questions={
 hi:'मुझे दो तंदूरी रोटी और एक दाल मखनी चाहिए',
 ta:'என்ன சாப்பிட இருக்கு?',en:'What do you serve?',
 te:'మీ దగ్గర ఏమి ఉంది?',kn:'ನಿಮ್ಮ ಬಳಿ ಏನು ಇದೆ?',ml:'നിങ്ങളുടെ പക്കൽ എന്തൊക്കെ ഉണ്ട്?',mr:'तुमच्याकडे काय आहे?',bn:'আপনাদের কাছে কী আছে?',gu:'તમારી પાસે શું છે?',pa:'ਤੁਹਾਡੇ ਕੋਲ ਕੀ ਹੈ?',od:'ଆପଣଙ୍କ ପାଖରେ କଣ ଅଛି?'}

const browser=await chromium.launch({channel:'msedge'})
let failed=0
try{
const p=await browser.newPage()
await p.goto('http://127.0.0.1:5173/api/mode')
for(const [code,text] of Object.entries(questions)){
 if(process.argv[2]&&!process.argv[2].split(',').includes(code))continue
 try{
 const result=await p.evaluate(async ({text,code})=>{
const post=async (route,data)=>{const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':data instanceof Blob?'audio/wav':'application/json'},body:data instanceof Blob?data:JSON.stringify(data)});if(!r.ok)throw Error(route+' '+r.status);return r}
const voice=await post('speak',{text,language:code+'-IN'})
const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await voice.arrayBuffer())
const wav=(parts,rate)=>{const a=parts[0],b=new ArrayBuffer(44+a.length*2),v=new DataView(b);for(const [offset,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])Array.from(str,(x,i)=>v.setUint8(offset+i,x.charCodeAt(0)));for(const [i,x] of [[4,b.byteLength-8],[16,16],[24,rate],[28,rate*2],[40,a.length*2]])v.setUint32(i,x,true);for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,x,true);a.forEach((x,i)=>v.setInt16(44+2*i,x*32767,true));return new Blob([b],{type:'audio/wav'})}
const heard=await (await post('listen',wav([audio.getChannelData(0)],16000))).json()
const {session}=await (await post('session',{seat:'seat_01'})).json()
const {reply,language,voiceUnavailable,order}=await (await post('turn',{session,revision:0,requestId:'ta',text:heard.transcript,detected:heard.language})).json()
await post('end',{session})

return {heard,language,ok:!voiceUnavailable&&language===code+'-IN'&&(code==='hi'?order.total===220:reply.includes('180')&&reply.includes('220')&&reply.includes('210'))}
},{code,text})
console.log(code,result.ok,result.language,result.heard.transcript)
if(!result.ok)failed++
}catch(e){console.log(code,e.message.slice(0,85));failed++}
}
}finally{await browser.close()}
process.exitCode=Number(failed>0)
