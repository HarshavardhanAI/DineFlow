import assert from 'node:assert/strict'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
import {languages} from '../../server/waiter/prompt.js'
const k=new Kitchen(),a=k.open('01'),b=k.open('02')
const update=(id,patch)=>k.edit(id,{...patch,version:k.dish(id).version})
const ask=async(s,text)=>(await converse(k,s,{text})).reply
assert.equal(languages.length,11)
assert.match(await ask(a,'What does Dal Makhani taste like?'),/typically.*creamy/)
assert.match(await ask(a,'How long for Dal Makhani?'),/12 minutes/)
assert.match(await ask(a,'meal under ₹300'),/₹/)
assert(k.recommend(a.prefs).every(o=>o.total<300))
await ask(b,'we are two people with ₹500')
assert.equal(b.prefs.people,2)
assert(k.recommend(b.prefs).every(o=>o.total<=500&&o.items.every(i=>i.quantity>=2)))
assert.equal(a.prefs.people,1)
const c=k.open('01')
assert.match(await ask(c,'something non-spicy'),/typically/)
update('dal_makhani',{flavour:['test flavour'],spiceLevel:1,servingSize:2,customizations:['test change']})
assert.match(await ask(c,'recommend mild food'),/Dal Makhani/)
assert.match(await ask(c,'Dal Makhani flavour'),/test flavour/)
assert.throws(()=>update('dal_makhani',{spiceLevel:6}))
update('dal_makhani',{temporary:true})
assert.match(await ask(a,'Dal Makhani'),/unavailable/)
assert(!k.recommend(a.prefs).some(o=>o.items.some(i=>i.id==='dal_makhani')))
update('dal_makhani',{temporary:false,remainingPortions:1})
const x=k.open('01'),y=k.open('02')
await ask(x,'2 Butter Naan')
await ask(x,'set 3 Butter Naan')
assert.equal(x.order.total,150)
await ask(x,'cancel')
assert.equal(x.order.items.length,0)
await ask(x,'Dal Makhani')
await ask(y,'Dal Makhani')
update('dal_makhani',{estimatedPrepMinutes:22})
assert.match(await ask(x,'yes'),/changed/)
assert(!x.receipt)
await ask(y,'yes')
await Promise.all([ask(x,'yes'),ask(y,'yes')])
assert.equal(k.orders.length,1)
assert.equal(k.dish('dal_makhani').remainingPortions,0)
k.progress(k.orders[0].id,'Rejected')
assert.equal(k.dish('dal_makhani').remainingPortions,1)
assert.throws(()=>k.progress(k.orders[0].id,'Rejected'))
const z=k.open('01')
await ask(z,'Butter Naan')
await ask(z,'I have a nut allergy')
await ask(z,'yes')
assert(!z.receipt&&z.hold)
assert.equal(k.open('01').prefs.budget,undefined)
console.log('Stock, budget, preferences, recipe gaps, quantity, cancellation, race, rejection and allergy checks passed')
const session=k.open('02')
for(const [text,language] of [['என்ன சாப்பிடலாம்?','ta-IN'],['मुझे कुछ बताइए','hi-IN'],['kuch suggest karo','hi-IN'],['What can I eat?','en-IN']]){
 const stub=async(path,{messages})=>{
   if(path==='translate')return Response.json({})
   const message=messages[0].content.includes('Session data')&&messages.at(-1).role==='user'
     ?{tool_calls:[{id:'r',type:'function',function:{name:'recommend',arguments:'{"budget":200}'}}]}
     :{content:JSON.stringify({reply:'Try the dal.',language})}
   return Response.json({choices:[{message}]})
 }
 const result=await converse(k,session,{text},stub)
 assert.equal(result.language,language);assert.equal(session.prefs.budget,200)
}
console.log('Stubbed Sarvam multilingual routing passed')
