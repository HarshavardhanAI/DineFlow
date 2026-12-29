import test from 'node:test'
import assert from 'node:assert/strict'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'

const tool=(name,args)=>({tool_calls:[{id:'t1',type:'function',function:{name,arguments:JSON.stringify(args)}}]})
const answer=reply=>({content:JSON.stringify({reply,language:'en-IN'})})
function setup(){
 const k=new Kitchen(),s=k.open('01'),calls=[]
 const ask=async(text,...steps)=>converse(k,s,{text},async(path,body)=>{
   assert.equal(path,'v2/chat/completions')
   assert.equal(body.model,'sarvam-105b')
   assert.equal(body.parallel_tool_calls,false)
   calls.push(structuredClone(body))
   assert.ok(steps.length,'unexpected call')
   return Response.json({choices:[{message:steps.shift()}]})
 })
 return {s,k,ask,calls}
}
const item={id:'butter_naan',quantity:2}
const edit=tool('edit_cart',{operations:[{...item,type:'ADD_ITEM'}]})

test('live questions use model prose and chained menu and quote results',async()=>{
 const {ask,calls,s}=setup()
 const prose='For a cozy snack to split, two butter naans cost ₹100.'
 const r=await ask('What could we share on a rainy afternoon?',tool('menu',{ids:[item.id]}),tool('quote',{items:[item]}),answer(prose))
 assert.equal(r.reply,prose)
 assert.equal(JSON.parse(calls[1].messages.at(-1).content)[0].price,50)
 assert.equal(JSON.parse(calls[2].messages.at(-1).content).quote.total,100)
 assert.equal(s.order.total,0)
 await ask('Why that one?',answer('It is easy to share.'))
 assert.equal(calls.at(-1).messages.at(-2).content,prose)
})

test('draft write stops the loop, rechecks changed stock and waits for explicit confirmation',async()=>{
 const {ask,s,k}=setup()
 await ask('Add two butter naan',edit)
 assert.equal(s.order.total,100)
 assert.equal(k.orders.length,0)
 k.edit(item.id,{version:0,estimatedPrepMinutes:18})
 assert.equal((await ask('confirm')).receipt,undefined)
 assert.equal((await ask('confirm')).receipt.total,100)
 assert.equal(k.orders.length,1)
})

test('reject invalid tools, parallel writes, fabricated prices and repeated lookups',async()=>{
 const {ask,k,s,calls}=setup()
 const lookup=tool('cart',{})
 for(const invalid of [tool('submit',{}),tool('edit_cart',{operations:[{type:'CONFIRM_ORDER'}]}),
   tool('edit_cart',{operations:[{type:'ADD_ITEM',...item,price:1}]}),
   {tool_calls:[...edit.tool_calls,...edit.tool_calls]},answer('That costs ₹999.')]){
   assert.match((await ask('What does naan cost?',invalid)).reply,/clarify/)
 }
 assert.match((await ask('More?',lookup,lookup,lookup,lookup)).reply,/clarify/)
 assert.equal(calls.length,9)
 assert.equal(s.order.total,0)
 assert.equal(k.orders.length,0)
})

test('safety and service tickets use the current table and original text',async()=>{
 const {ask,k,s}=setup()
 await ask('Bring water',tool('staff',{safety:false}))
 assert.equal(k.tickets[0].text,'Bring water')
 await ask('I have a nut allergy')
 assert.equal(s.hold,true)
 assert.equal(k.tickets[1].safety,true)
 assert.match((await ask('Add bread')).reply,/staff/)
 assert.equal(s.order.total,0)
})

test('Tamil food question gets current stock even with an empty 105B response',async()=>{
 const k=new Kitchen(),s=k.open('01'),events=[]
 k.dish('butter_naan').remainingPortions=0
 const call=async(path,body)=>{
   if(path==='translate')return Response.json({})
   if(body.messages[0].content.includes('Available menu:')){
     assert.doesNotMatch(body.messages[0].content,/Butter Naan/)
     assert.equal(body.tools,undefined)
   }
   return Response.json({choices:[{message:{content:null}}]})
 }
 const result=await converse(k,s,{text:'சாப்பிட என்ன இருக்கு?'},call,name=>events.push(name))
 assert.equal(result.language,'ta-IN')
 assert.ok(events.includes('Server lookup · menu'))
 assert.match(result.reply,/Dal Makhani ₹180/)
 assert.match(result.reply,/Jeera Rice ₹120/)
 assert.doesNotMatch(result.reply,/Butter Naan|clarify/)
 assert.equal(s.order.total,0)
})

test('English overview keeps complete model prose and replaces vague replies',async()=>{
 const k=new Kitchen(),s=k.open('01')
 const text='What is there to eat?'
 for(const prose of ['What would you like?', 'Here are our choices. '+k.food.map(d=>d.name+' ₹'+d.price).join(', ')]){
   const result=await converse(k,s,{text},async()=>Response.json({choices:[{message:answer(prose)}]}))
   assert.match(result.reply,/Butter Naan ₹50/)
   if(prose.startsWith('Here'))assert.equal(result.reply,prose)
 }
 assert.equal(s.order.total,0)
})

test('Tamil combo selection preserves the existing draft and requires confirmation',async()=>{
 const {ask,s,k}=setup()
 await ask('add naan and paneer',tool('edit_cart',{operations:['butter_naan','paneer_butter_masala'].map(id=>({type:'ADD_ITEM',id,quantity:1}))}))
 assert.equal(s.order.total,270)
 const offer=await ask('எனக்கு காரமாக சாப்பிடணும். காரமா இங்கே என்ன இருக்கு?',tool('recommend',{meal:true,flavours:['spicy']}))
 assert.match(offer.reply,/1\. Chole Masala \+ Veg Biryani ₹340/)
 assert.equal(s.order.total,270)
 const readback={content:JSON.stringify({reply:'மொத்தம் ₹610. அனுப்பட்டுமா?'})}
 await converse(k,s,{text:'இதுல எனக்கு combo 1 குடு.'},async(path,body)=>{
   assert.equal(body.tools,undefined)
   return Response.json({choices:[{message:readback}]})
 })
 assert.equal(s.order.total,610)
 assert.equal(s.order.status,'pending_confirmation')
 assert.equal(k.orders.length,0)
 assert.equal(s.meals,null)
})

test('numbered meals recheck stock and never cross sessions',async()=>{
 const {ask,s,k}=setup()
 await ask('recommend a meal',tool('recommend',{meal:true}))
 const other=k.open('02')
 const fail=()=>assert.fail('unexpected provider call')
 await converse(k,other,{text:'add combo 1'},fail)
 assert.equal(other.order.total,0)
 k.dish(s.meals[0].items[0].id).available=false
 await ask('add combo 1')
 assert.equal(s.order.total,0)
})

test('spicy combos require a spicy main, remember heat and allow mild instead',async()=>{
 const {ask,s,k}=setup()
 const spicy=await ask('எனக்கு காரமா ஒரு combo recommend பண்ணு')
 assert.match(spicy.reply,/காரமான/)
 assert.deepEqual(s.meals.map(m=>m.items[0].id),['chole_masala','kadai_paneer'])
 assert.doesNotMatch(spicy.reply,/Dal Makhani|Paneer Butter Masala/)
 const again=await ask('recommend another combo',tool('recommend',{flavours:[]}))
 assert.match(again.reply,/Chole Masala/)
 assert.doesNotMatch(again.reply,/Dal Makhani/)
 const mild=await ask('mild combo please',tool('recommend',{}))
 assert.doesNotMatch(mild.reply,/Chole Masala|Kadai Paneer/)
 assert.match(mild.reply,/Dal Makhani/)
 k.dish('chole_masala').spiceLevel=1
 k.dish('kadai_paneer').available=false
 const none=await ask('recommend a spicy food combo')
 assert.match(none.reply,/காம்போ இப்போது இல்லை/)
 assert.equal(s.meals,null)
 assert.equal(s.order.total,0)
})
