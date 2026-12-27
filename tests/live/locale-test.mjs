import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
import {languages} from '../../server/waiter/prompt.js'
import {validReply} from '../../server/waiter/language.js'
const questions={
 hi:'मुझे दो तंदूरी रोटी और एक दाल मखनी चाहिए',
 ta:'என்ன சாப்பிட இருக்கு?',en:'What do you serve?',
 te:'మీ దగ్గర ఏమి ఉంది?',kn:'ನಿಮ್ಮ ಬಳಿ ಏನು ಇದೆ?',ml:'നിങ്ങളുടെ പക്കൽ എന്തൊക്കെ ഉണ്ട്?',mr:'तुमच्याकडे काय आहे?',bn:'আপনাদের কাছে কী আছে?',gu:'તમારી પાસે શું છે?',pa:'ਤੁਹਾਡੇ ਕੋਲ ਕੀ ਹੈ?',od:'ଆପଣଙ୍କ ପାଖରେ କଣ ଅଛି?'}
async function call(path,data){
 const r=await fetch('https://api.sarvam.ai/'+path,{method:'POST',headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 return r
}
let fails=0
for(const lang of languages){
 try{
 const k=new Kitchen(),s=k.open('01'),text=questions[lang.slice(0,2)]
 const r=await converse(k,s,{text,detected:lang},call)
 const ok=r.language===lang&&!r.voiceUnavailable&&(lang==='en-IN'||validReply(s.lastAnswer,r.reply,lang))&&(lang==='hi-IN'?s.order.total===220:s.lastAnswer.includes('Dal Makhani')&&s.lastAnswer.includes('Fresh Lime Soda'))
 const response=await call('text-to-speech/stream',{text:r.reply,language_code:lang,model:'bulbul:v3',speaker:'shubh',output_audio_codec:'mp3'})
 const size=(await response.arrayBuffer()).byteLength
 console.log(lang,ok,size,s.lastAnswer.slice(0,42))
 if(!ok||size<500)fails++
 }catch(e){console.log(lang,e.message);fails++}
}
process.exitCode=Number(fails>0)
