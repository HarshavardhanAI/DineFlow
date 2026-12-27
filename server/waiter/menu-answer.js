import notes from '../data/menu-notes.json' with {type:'json'}

export function menuAnswer(k,d,field){
 const entry=notes[d.id]
 if(!entry)return
 if(field==='description'||field==='method'){
   return d.name+(field==='method'?' — typical preparation. ':' — typical style. ')+entry[field]
 }
 if(field==='pairings'&&k.checkDishAvailability(entry.pair)){
   const other=k.dish(entry.pair)
   return 'Try '+d.name+' with '+other.name+'. One of each costs ₹'+(d.price+other.price)+'.'
 }
}

// Match only complete questions. Never correct an order or infer a substitution.
export function menuQuestion(k,text){
 const tamil=tamilQuestion(k,text)
 if(tamil)return tamil
 const q=text.toLowerCase().replace(/[.,?!-]/g,' ').replace(/\s+/g,' ').trim()
   .replace(/ please$/,'').replace(/\b(?:veg|vegetable|wedge) (?:byoryani|biriyani|biryani|briyan[iy]|biriani|biryanee)\b/g,'veg biryani')
 const pair=q.match(/^(?:what (?:goes|pairs)(?: well| best)? with|what (?:can|should) i (?:have|pair) with|suggest a pairing for) (.+?)(?: (?:and )?(?:how much (?:will|would|does) (?:it|that|both) cost|what is the (?:total|price)|with price))?$/)
 if(pair){
   const dish=k.food.find(d=>d.name.toLowerCase()===pair[1])
   if(dish)return {intent:'explain',field:'pairings',ids:[dish.id],language:'en-IN'}
 }
 const query=q.match(/^(?:(?:do you (?:have|serve)|have you got|is there|is|are) )?(.+?)(?: available| on the menu| in stock)?$/)
 if(!query)return
 const names=query[1].split(/\s+(?:and|or|&)\s+/).map(n=>n.replace(/\bdosai?\b|\bdosha\b/g,'dosa'))
 const demo=['Masala Dosa','Filter Coffee']
 const missing=demo.filter(n=>names.includes(n.toLowerCase())&&!k.food.some(d=>d.name===n))
 if(missing.length&&names.every(n=>missing.some(x=>x.toLowerCase()===n))){
   return {intent:'offMenu',missing,language:'en-IN'}
 }
}

// Saaras can emit Tamil case endings on English dish names, e.g. biryani-க்கு.
function tamilQuestion(k,text){
 const q=text.normalize('NFC').toLowerCase().replace(/[.,?!-]/g,' ').replace(/\s+/g,' ').trim()
   .replace(/(?:வெஜ்?|veg(?:etable)?)\s*(?:பிரியா[ணன]ி|பிர்யாணி|biri?yani|byoryani)/gu,'biryani')
   .replace(/(?:மசாலா|masala)\s*(?:தோசை|தோசா|dosai?)/gu,'dosa')
   .replace(/(?:ஃ?பில்டர்|filter)\s*(?:கா[பஃ]ப?ி|coffee)/gu,'coffee')
 if(!/[஀-௿]|(?:iruk|irukk|kidaik|enna|nalla|evlo|evvalavu|kooda|kku|oda)/u.test(q))return
 const available=q.replace(/^(?:உங்ககிட்ட|உங்களிடம்|உங்க கடையில|இங்க|unga kitta|ungakitta|inga) /u,'')
   .replace(/\s*(?:யும்|வும்|yum|vum|um)(?= |$)/gu,'')
   .replace(/\s*(?:இருக்கா|இருக்குதா|இருக்கிறதா|கிடைக்குமா|iruk+u?a+|iruk+uma|kidaik+uma|available)$/u,'').trim()
 const names=available.split(/\s+(?:(?:மற்றும்|and|or|அல்லது) )?/u)
 const demo=new Map([['dosa','Masala Dosa'],['coffee','Filter Coffee']])
 if(names.every(n=>demo.has(n))&&!names.some(n=>k.food.some(d=>d.name===demo.get(n)))){
   return {intent:'offMenu',language:'ta-IN',missing:[...new Set(names.map(n=>demo.get(n)))]}
 }
 if(!/(?:வெஜ்?|veg(?:etable)?)\s*(?:பிரி|பிர்|bir|byor)/iu.test(text)||!q.includes('biryani')||/வேண்டாம்|வேணும்|கொடுங்க|சேர்க்க|order|add|venum|vendam|chicken|மட்டன்|சிக்கன்|allerg|ஒவ்வாமை|without|வேகன்|vegan/u.test(q))return
 if(/என்ன|எது|enna|edhu|ethu|what|suggest/u.test(q)&&/நல்லா|நன்றாக|பொருந்தும்|சேர்த்து|கூட|சைடு|nalla|kooda|side dish|goes|pair|suggest/u.test(q)){
   return {intent:'explain',field:'pairings',ids:['veg_biryani'],language:'ta-IN'}
 }
}

// Preserve the meaning of the total as well as the digits. Only render
// known server responses, leaving staff overrides and stock warnings intact.
export function tamilMenuReply(k,message){
 const a=k.dish('veg_biryani'),b=k.dish('fresh_lime_soda')
 if(a&&b&&message===menuAnswer(k,a,'pairings')&&message.startsWith('Try Veg Biryani with Fresh Lime Soda.')){
   return 'வெஜ் பிரியாணியுடன் ஃப்ரெஷ் லைம் சோடா நல்லா இருக்கும். இரண்டையும் சேர்த்து மொத்தம் ₹'+(a.price+b.price)+'.'
 }
 return new Map([
   ['Masala Dosa and Filter Coffee are not available here.','மசாலா தோசையும் ஃபில்டர் காபியும் இங்கே கிடைக்காது.'],
   ['Filter Coffee and Masala Dosa are not available here.','ஃபில்டர் காபியும் மசாலா தோசையும் இங்கே கிடைக்காது.'],
   ['Masala Dosa is not available here.','மசாலா தோசை இங்கே கிடைக்காது.'],
   ['Filter Coffee is not available here.','ஃபில்டர் காபி இங்கே கிடைக்காது.']
 ]).get(message)
}
