import test from 'node:test'
import assert from 'node:assert/strict'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'

function fixture(...steps){
 const k=new Kitchen(),s=k.open('01'),calls=[],events=[]
 const call=async(path,data)=>{
   calls.push({path,data:structuredClone(data)})
   const step=steps.shift()
   if(path==='translate')return Response.json({translated_text:step})
   return Response.json({choices:[{message:step?.tool_calls?step:{content:JSON.stringify(step)}}]})
 }
 return {k,s,calls,events,ask:input=>converse(k,s,typeof input==='string'?{text:input}:input,call,e=>events.push(e))}
}

test('Tamil tool answer goes directly to voice and history',async()=>{
 const reply='பட்டர் நான் ₹50. எத்தனை வேண்டும்?'
 const {ask,calls,s,events}=fixture({tool_calls:[{id:'a',type:'function',function:{name:'menu',arguments:'{"ids":["butter_naan"]}'}}]},{reply,language:'ta-IN'})
 const r=await ask('Butter naan evlo?')
 assert.equal(r.reply,reply)
 assert.equal(r.voiceUnavailable,false)
 assert.equal(calls.length,2)
 assert.match(calls[0].data.messages[0].content,/"targetLanguage":"ta-IN"/)
 assert.equal(s.history.at(-1).content,reply)
 assert.ok(events.includes('Direct 105B reply · ta-IN'))
})

test('Tamil overview uses one 105B call and preserves prices',async()=>{
 const k=new Kitchen()
 const reply='இன்றைய உணவு வகைகள்: '+k.food.map(d=>d.name+' ₹'+d.price).join(', ')+'. எது வேண்டும்?'
 const {ask,calls}=fixture({reply})
 const r=await ask('சாப்பிட என்ன இருக்கு?')
 assert.equal(r.reply,reply)
 assert.equal(calls.length,1)
 assert.match(calls[0].data.messages[0].content,/directly in ta-IN/)
})

test('English response to Hindi speech falls back once to Translate',async()=>{
 const {ask,calls}=fixture({reply:'What do you prefer?',language:'hi-IN'},'आपको क्या पसंद है?')
 const r=await ask({text:'Aap kya suggest karenge?',detected:'hi-IN'})
 assert.equal(r.reply,'आपको क्या पसंद है?')
 assert.deepEqual(calls.map(c=>c.path),['v2/chat/completions','translate'])
})

test('server readback checks numbers before fallback, never edits the draft twice',async()=>{
 const {ask,s,calls}=fixture({reply:'பட்டர் நான் ₹999'},'1 பட்டர் நான் ₹50, 7 நிமிடங்கள். அனுப்பவா?')
 s.language='ta-IN'
 const r=await ask({action:{type:'ADD_ITEM',id:'butter_naan',quantity:1}})
 assert.equal(r.order.total,50)
 assert.equal(r.voiceUnavailable,false)
 assert.match(r.reply,/₹50/)
 assert.equal(calls[1].path,'translate')
 assert.equal(calls.length,2)
})

test('failed translation suppresses playback and keeps original text',async()=>{
 const {ask,calls}=fixture({reply:'Would you like rice?',language:'ta-IN'},'சாதம் ₹500?')
 const r=await ask('என்ன பரிந்துரைப்பீர்கள்?')
 assert.equal(r.voiceUnavailable,true)
 assert.equal(r.reply,'Would you like rice?')
 assert.equal(calls.length,2)
})

test('a valid native kitchen readback needs no Translate call',async()=>{
 const reply='1 பட்டர் நான் ₹50, 7 நிமிடங்கள். அனுப்பவா?'
 const {ask,s,calls}=fixture({reply})
 s.language='ta-IN'
 const r=await ask({action:{type:'ADD_ITEM',id:'butter_naan',quantity:1}})
 assert.equal(r.reply,reply)
 assert.equal(calls.length,1)
 assert.equal(calls[0].path,'v2/chat/completions')
})

test('explicit Hindi switch overrides English speech and subsequent menu hint',async()=>{
 const {ask,calls}=fixture({reply:'ज़रूर, अब हिंदी में बात करेंगे।',requestedLanguage:'hi-IN',language:'hi-IN'})
 const r=await ask({text:'Speak Hindi please',detected:'en-IN'})
 assert.equal(r.language,'hi-IN')
 assert.equal(calls.length,1)
 await ask('show menu')
 assert.match(calls[1].data.messages[0].content,/directly in hi-IN/)
})
