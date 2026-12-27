// Conservative local parsing for complete requests. Unmatched speech goes to the model.
const aliases={
 dal_makhani:['தால் மக்கனி','தால் மகானி','தால் மக்கானி','दाल मखनी'],
 paneer_butter_masala:['பனீர் பட்டர் மசாலா','पनीर बटर मसाला'],
 kadai_paneer:['கடாய் பனீர்'],chole_masala:['சோலே மசாலா','chole'],
 butter_naan:['பட்டர் நான்','बटर नान','butter naans'],
 tandoori_roti:['தந்தூரி ரொட்டி','तंदूरी रोटी','तंदूरी रोटियाँ','tandoori rotis'],
 veg_biryani:['வெஜ் பிரியாணி','veg biriyani','वेज बिरयानी']
}
const numbers=new Map(['one oru ஒரு ஒன்னு एक','two rendu இரண்டு ரெண்டு दो','three moonu மூன்று மூணு तीन','four நான்கு चार','five ஐந்து पाँच'].flatMap((group,i)=>group.split(' ').map(word=>[word,i+1])))
function parseItems(k,text){
 const entries=k.food.flatMap(d=>[d.name,...d.regionalNames,...aliases[d.id]||[]].map(n=>[n.toLowerCase(),d.id])).sort((a,b)=>b[0].length-a[0].length)
 const ops=[]
 while(text){
   const first=text.split(' ')[0]
   const count=numbers.get(first)??(/^\d+$/.test(first)?Number(first):null)
   if(count!==null)text=text.slice(first.length).trim()
   const item=entries.find(([name])=>text===name||text.startsWith(name+' '))
   if(!item)return
   ops.push({type:'ADD_ITEM',id:item[1],quantity:count??1})
   text=text.slice(item[0].length).trim().replace(/^(?:and|மற்றும்|और) /,'')
 }
 return ops.length?ops:null
}
export function routeRequest(k,s,text){
 const q=text.normalize('NFC').toLowerCase().replace(/[,.!?।]/gu,' ').trim().replace(/\s+/g,' ')
 if(/^(?:how is (.+) (?:prepared|made|cooked)|(.+) எப்படி செய்வீங்க|(.+) epdi seiveenga)$/.test(q)){
   const name=q.replace(/^how is /,'').replace(/ (prepared|made|cooked|எப்படி செய்வீங்க|epdi seiveenga)$/,'')
   const dishes=parseItems(k,name)
   if(dishes?.length===1)return {intent:'explain',field:'method',ids:[dishes[0].id]}
 }
 const order=operations=>({intent:'order',operations})
 const lines=s.order.items
 if(/^(?:speak (?:in )?english|english please|தமிழ்ல பேசுங்க|தமிழில் பேசுங்கள்|tamil la pesunga|speak tamil)$/.test(q))
   return {intent:'switch',requestedLanguage:q.includes('english')?'en-IN':'ta-IN'}
 if(/^(?:what (?:did i order|is in my cart)|show my (?:cart|order)|நான் என்ன ஆர்டர் செய்தேன்|என்னோட ஆர்டர் என்ன|naan enna order pannen|ennoda order enna)$/.test(q))
   return order([{type:'VIEW_ORDER'}])
 if(/^(?:what is the weather|how is the weather|இன்று வானிலை|innaiku weather)/.test(q))return {intent:'clarify'}
 if(/^(?:give me that one|i'll take that|அதைக் கொடுங்க|adha kudunga)$/.test(q))
   return s.suggested?order([{type:'ADD_ITEM',id:s.suggested,quantity:1}]):{intent:'clarify'}
 if(/^(?:add both|order both|இரண்டையும் சேருங்க|rendayum add pannunga)$/.test(q))
   return s.pair?.length===2?order(s.pair.map(id=>({type:'ADD_ITEM',id,quantity:1}))):{intent:'clarify'}
 if(/^(?:what goes (?:well )?with it|அதோட என்ன நல்லா இருக்கும்|athoda enna nalla irukkum)$/.test(q)){
   const ids=s.focus?.length?s.focus:s.options
   return ids?.length===1?{intent:'explain',field:'pairings',ids}:{intent:'whichDish'}
 }
 if(/^(?:suggest |show me |recommend )?(?:two |2 |rendu |இரண்டு )?பனீர் உணவுகள் சொல்லுங்க$|^(?:(?:suggest|show me|recommend) )?(?:two|2|rendu) paneer dishes(?: sollunga)?$/.test(q))return {intent:'paneerOptions'}
 if(s.options?.length&&/^(?:which (?:one )?is (?:less spicy|milder)|எது காரம் குறைவு|edhu kaaram kammi)$/.test(q))
   return {intent:'compare',compareTaste:'mild'}
 if(/^(?:i want something creamy|க்ரீமியா ஏதாவது வேணும்|creamy ah ethavathu venum)$/.test(q))return {intent:'recommend',preferences:{flavours:['creamy']}}
 if(/^(?:suggest something mild|எனக்கு காரம் கம்மியா ஏதாவது சொல்லுங்க|kaaram kammiya ethavathu sollunga)$/.test(q))return {intent:'recommend',preferences:{mild:true}}
 const meal=q.match(/^(?:i have )?₹?(\d+) *(?:rupees ku |ரூபாய்க்கு )?(?:suggest a complete meal|முழு உணவு பரிந்துரைக்கவும்|full meal suggest pannunga)$/)
 if(meal)return {intent:'recommend',preferences:{budget:Number(meal[1]),meal:true}}
 const update=q.match(/^(?:(?:actually )?make it (.+)|மூணா மாத்துங்க|moona maathunga)$/)
 const remove=/^(?:remove one|take one off|ஒன்னு குறைங்க|onnu kammi pannunga)$/.test(q)
 if(remove||update){
   if(lines.length!==1)return {intent:'clarify'}
   const item=lines[0]
   const quantity=remove?item.quantity-1:update[1]?numbers.get(update[1])??Number(update[1]):3
   if(!Number.isInteger(quantity)||quantity<0)return {intent:'clarify'}
   return order([{type:remove&&!quantity?'REMOVE_ITEM':'UPDATE_QUANTITY',id:item.id,quantity}])
 }
 const swap=q.match(/^(?:(?:no i changed my mind )?i want (.+) instead|வேண்டாம் அதற்கு பதிலாக (.+) வேணும்|adhukku badhila (.+) venum)$/)
 if(swap){
   const ops=parseItems(k,swap.slice(1).find(Boolean))
   if(lines.length!==1||!ops)return {intent:'clarify'}
   return order([{type:'REMOVE_ITEM',id:lines[0].id},...ops])
 }
 const body=q.replace(/^(?:please add|add|give me|enakku|मुझे) /,'').replace(/ (?:please|add pannunga|venum|வேணும்|சேருங்க|கொடுங்க|चाहिए)$/,'')
 if(body!==q&&!/[?]/.test(text)){
   const ops=parseItems(k,body)
   if(ops)return order(ops)
 }
}
