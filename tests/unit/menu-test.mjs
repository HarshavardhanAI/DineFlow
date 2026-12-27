import assert from 'node:assert/strict'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'
import {menuAnswer} from '../../server/waiter/menu-answer.js'
const k=new Kitchen()
for(const d of k.food){
 for(const field of ['description','method','pairings'])assert.ok(menuAnswer(k,d,field),d.name)
}
const s=k.open('01')
const ask=async text=>(await converse(k,s,{text})).reply
assert.match(await ask('How is Dal Makhani prepared?'),/kidney beans/)
assert.match(await ask('Describe Dal Makhani'),/earthy/)
assert.match(await ask('What goes with Dal Makhani?'),/Jeera Rice.*300/)
k.dish('jeera_rice').remainingPortions=0
assert.doesNotMatch(await ask('What goes with Dal Makhani?'),/Jeera Rice/)
k.dish('dal_makhani').method='Kitchen override'
assert.match(await ask('How is Dal Makhani prepared?'),/Kitchen override/)
assert.match(await ask('Dal Makhani ingredients?'),/unverified/)
assert.equal(s.order.total,0)
console.log('Menu answers passed')

const liveLike=async text=>(await converse(k,s,{text,detected:'en-IN'},async()=>{throw Error('Unexpected model call')})).reply
for(const name of ['Veg Biryani','Veg Byoryani','Veg Biriyani']){
 const reply=await liveLike('What goes well with '+name+' and how much will it cost?')
 assert.match(reply,/Veg Biryani with Fresh Lime Soda.*₹230/)
 assert.doesNotMatch(reply,/Main course/)
}
assert.equal(await liveLike('Do you have Masala Dosa and Filter Coffee?'),'Masala Dosa and Filter Coffee are not available here.')
assert.equal(await liveLike('Is Filter Coffee available?'),'Filter Coffee is not available here.')
assert.equal(await liveLike('Do you serve Masala Dosa?'),'Masala Dosa is not available here.')
k.dish('fresh_lime_soda').remainingPortions=0
assert.doesNotMatch(await liveLike('What goes well with Veg Biryani?'),/Fresh Lime Soda|230/)
assert.equal(s.order.total,0)
console.log('TC03 and TC04 passed')

const tk=new Kitchen()
const tamilAsk=async text=>{
 const session=tk.open('01')
 const result=await converse(tk,session,{text},async()=>{throw Error('Unexpected API call')})
 assert.equal(result.language,'ta-IN')
 assert.equal(result.voiceUnavailable,false)
 assert.equal(result.order.total,0)
 return result.reply
}
for(const text of ['Veg biryani-க்கு என்ன நல்லா இருக்கும்? மொத்தம் எவ்வளவு ஆகும்?', 'வெஜ் பிரியாணிக்கு என்ன நல்லா இருக்கும்?', 'veg biriyani kooda enna nalla irukkum total evlo?']){
 assert.match(await tamilAsk(text),/லைம் சோடா.*மொத்தம் ₹230/)
}
for(const text of ['உங்ககிட்ட மசாலா தோசையும் filter coffee-யும் இருக்கா?', 'மசாலா தோசை மற்றும் ஃபில்டர் காபி இருக்கா?', 'masala dosa and filter coffee irukka?']){
 assert.match(await tamilAsk(text),/தோசை.*காபி.*கிடைக்காது/)
}
console.log('Tamil, code-mixed and Tanglish menu questions passed')
