import assert from 'node:assert/strict'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
for(const [text,count] of [['ஆ, veg biryani குடுங்கள்.',1],['ரெண்டு veg biryani கொடுங்க',2],['3 veg biryani please',3]]){
 const k=new Kitchen(),s=k.open('02')
 const ask=text=>converse(k,s,{text})
 await ask('Rice-ல என்ன variety இருக்கு?')
 await ask('எது காரமாக இருக்கும்?')
 assert.equal(s.suggested,'veg_biryani')
 await ask(text)
 assert.equal(s.order.total,count*180)
 const repeat=await ask("Sorry, I can't get you.")
 assert.equal(repeat.language,'en-IN')
 assert.match(repeat.reply,/Veg Biryani/)
 assert.equal(s.order.total,count*180)
 assert.equal(k.orders.length,0)
 await ask('send it')
 assert.equal(k.orders.length,1)
}
console.log('Tamil choices, quantity and repeat passed')
