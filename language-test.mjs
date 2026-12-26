import assert from 'node:assert/strict'
import {choose,validReply,localize} from './server/language.js'
assert.equal(choose('menu please','ta-IN',{language:'en-IN'},'hi-IN'),'ta-IN')
assert.equal(choose('How much?', 'en-IN',{language:'hi-IN'},'hi-IN'),'en-IN')
assert.equal(choose('मराठी','mr-IN',{},'hi-IN'),'mr-IN')
assert.equal(choose('తెలుగు',null,{},'en-IN'),'te-IN')
assert.equal(choose('English please','ta-IN',{requestedLanguage:'en-IN'},'ta-IN'),'en-IN')
assert(validReply('₹180','दाल ₹१८०','hi-IN'))
assert(!validReply('₹180','दाल ₹१९०','hi-IN'))
assert.equal(await localize(async()=>{throw Error()},'Total ₹180','ta-IN',async()=>({reply:'Total ₹180'})),null)
console.log('Language and numeric validation passed')
