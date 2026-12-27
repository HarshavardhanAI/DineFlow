import assert from 'node:assert/strict'
import {choose,validReply,localize} from '../../server/waiter/language.js'
assert.equal(choose('menu please','ta-IN',{language:'en-IN'},'hi-IN'),'ta-IN')
assert.equal(choose('How much?', 'en-IN',{language:'hi-IN'},'hi-IN'),'en-IN')
assert.equal(choose('मराठी','mr-IN',{},'hi-IN'),'mr-IN')
assert.equal(choose('తెలుగు',null,{},'en-IN'),'te-IN')
assert.equal(choose('English please','ta-IN',{requestedLanguage:'en-IN'},'ta-IN'),'en-IN')
assert(validReply('₹180','दाल ₹१८०','hi-IN'))
assert(!validReply('₹180','दाल ₹१९०','hi-IN'))
assert.equal(await localize(async()=>{throw Error()},'Total ₹180','ta-IN',async()=>({reply:'Total ₹180'})),null)
console.log('Language and numeric validation passed')

const {fullMenuLanguage}=await import('../../server/waiter/browse.js')
for(const [language,questions] of Object.entries({
 ml:['നിങ്ങളുടെ പക്കൽ എന്തൊക്കെ ഉണ്ട്?', 'നിങ്ങളുടെ പക്കൽ എന്തൊക്കെയുണ്ട്?'],
 bn:['আপনাদের কাছে কী আছে?', 'আপনাদের কাছে কি আছে?']
}))for(const question of questions)assert.equal(fullMenuLanguage(question),language+'-IN')
console.log('Spoken menu variants passed')
