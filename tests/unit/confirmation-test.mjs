import assert from 'node:assert/strict'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
const k=new Kitchen()
const neverCall=()=>{throw Error('Expected direct confirmation handling')}
for(const text of ['send it','Send it.','Yes, send it please!','Please send it to the kitchen','Confirm my order','भेज दो','அனுப்புங்க','yes']){
 const kitchen=new Kitchen(),s=kitchen.open('01')
 await converse(kitchen,s,{text:'1 Jeera Rice'})
 const before=kitchen.dish('jeera_rice').remainingPortions
 const result=await converse(kitchen,s,{text,detected:'en-IN'},neverCall)
 assert.equal(result.receipt?.total,120,text)
 assert.equal(kitchen.dish('jeera_rice').remainingPortions,before-1)
 assert.equal(kitchen.orders.length,1)
}
for(const text of ["don't send it",'do not send it','send it?','send it but add one naan','not yet']){
 const s=k.open('02')
 await converse(k,s,{text:'1 Jeera Rice'})
 const mistakenAI=async()=>({json:async()=>({choices:[{message:{content:JSON.stringify({intent:'order',operations:[{type:'CONFIRM_ORDER'}]})}}]})})
 await converse(k,s,{text},mistakenAI)
 assert.equal(k.orders.length,0)
}
const s=k.open('01')
await converse(k,s,{text:'send it'})
assert.equal(k.orders.length,0)
await converse(k,s,{text:'1 Jeera Rice'})
k.edit('jeera_rice',{version:0,estimatedPrepMinutes:20})
await converse(k,s,{text:'send it'})
assert.equal(k.orders.length,0)
await converse(k,s,{text:'send it'})
assert.equal(k.orders.length,1)
console.log('Confirmation, negative phrases and inventory revalidation passed')
