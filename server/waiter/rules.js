import {explicitSend} from './native.js'
export const yes=/^(yes( please)?|confirm( order)?|place (it|the order)|go ahead|haan( ji)?|हाँ( जी)?|हां( जी)?|जी हाँ|ठीक है|कर दो|पक्का|ஆம்|சரி|aama|seri|అవును|సరే|avunu|ಹೌದು|ಸರಿ|അതെ|ശരി|हो|होय|হ্যাঁ|હા|ਹਾਂ|ହଁ)[.!। ]*$/iu
// Only complete, affirmative utterances can approve the last readback.
export function confirms(text){
 const phrase=text.trim().replace(/[,.!।]+/gu,' ').replace(/\s+/g,' ').trim()
 return explicitSend(text)||yes.test(phrase)||/^(?:(?:yes|yeah|ok|okay|sure|go ahead|haan|हाँ|हां) )?(?:please )?(?:(?:send|place|confirm|submit) (?:it|this|that|(?:(?:the|my|this) )?order)(?: to (?:the )?kitchen)?|send it now|go ahead and send it|bhej do|भेज दो|भेज दीजिए|send कर दो|அனுப்புங்க|அனுப்புங்கள்|పంపండి)(?: please)?$/iu.test(phrase)
}
export const danger=/allerg|anaphyla|एलर्ज|அலர்ஜ|ஒவ்வாம|అలర్జ|ಅಲರ್ಜ|അലർജ|অ্যালার্জ|એલર્જ|ਐਲਰਜ|ଆଲର୍ଜ/iu
export const repeatRequest=/^(?:(?:sorry|please|wait) )?(?:i (?:can't|cant|cannot|didn't|didnt|don't|dont) (?:get|understand|catch)(?: you| that| it)?|(?:can|could) you (?:please )?(?:repeat(?: that)?|say (?:it|that) again)|repeat(?: that)?|say (?:that|it) again|புரியவில்லை|புரியல|மறுபடியும் சொல்லுங்க|समझ नहीं आया)(?: please)?$/u
const portions=new Map([['one',1],['ஒரு',1],['ஒன்று',1],['ஒன்னு',1],['two',2],['ரெண்டு',2],['இரண்டு',2],['three',3],['மூன்று',3],['four',4],['நான்கு',4]])
export const plain=text=>text.toLowerCase().normalize('NFC').replace(/’/g,"'").replace(/[,.!।?]+/g,' ').trim().replace(/\s+/g,' ')

// Only shortcut an unambiguous choice from the just-offered dishes.
export function offeredChoice(k,s,text){
 if(!s.options?.length||/[?？]/.test(text))return
 const q=plain(text).replace(/^(?:ஆ|ஆமா|ஆமாம்|ஆம்|சரி|yes|yeah|okay|ok|please|give me|i'll take) /u,'')
   .replace(/ (?:குடுங்கள்|கொடுங்கள்|குடுங்க|கொடுங்க|வேண்டும்|வேணும்|தாங்க|kudunga|kodunga|venum|please)$/u,'')
 const words=q.split(' ')
 const count=portions.get(words[0])??(/^\d+$/.test(words[0])?Number(words[0]):undefined)
 const name=count===undefined?q:words.slice(1).join(' ').replace(/^(?:plates?|portions?|பிளேட்) /u,'')
 const matches=s.options.filter(id=>{
   const dish=k.dish(id)
   return [dish.name,...dish.regionalNames].some(n=>plain(n)===name)
 })
 if(matches.length===1)return {type:'ADD_ITEM',id:matches[0],quantity:count??1}
}
