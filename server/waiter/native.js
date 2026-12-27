// Recognize menu terms across scripts even when Saaras code-mixes dish names.
const food={
 dal_makhani:/dal (?:makh?ani|মাখানি)|[दड]ा[लळ] मा?ख|దాల్ మఖ|ದಾಲ್ ಮಖ|ദാൽ മഖ|ডাল মাখ|દા[લળ] મખ|ਦਾਲ ਮੱ?ਖ|ଡାଲ[୍ି]? ମା?ଖ/iu,
 paneer_butter_masala:/(?:paneer|पनीर|పనీర్|ಪನೀರ್|പന്ന?ീർ|പനീർ|পনির|પનીર|ਪਨੀਰ|ପନିର)\s*(?:butter|मक्खन|ਮੱਖਣ|ਬਟਰ|बटर|బటర్|ಬೆಣ್ಣೆ|ബട്ടർ|বাটার|બટર|ਬਟਰ|ବଟର)\s*(?:masala|मसाल|మసాల|ಮಸಾಲ|മസാല|মশল|મસાલ|ਮਸਾਲ|ମସାଲ)/iu,
 kadai_paneer:/ka(?:da|dha)i paneer|कड़ाही|कढाई|కడాయి|ಕಡಾಯಿ|കടായി|কড়াই|કડાઈ|ਕੜਾਹੀ|କଡ଼ାଇ/iu,
 veg_biryani:/(?:veg(?:etable|etarian)?|वेज़?ी?|सब्जी|ತರಕಾರಿ|શાકભાજીની|ਸਬਜ਼ੀ|వెజ్|ವೆಜ್|വെജ്|ভেজ|વેજ|ਵੈਜ|ଭେଜ୍?)\s*(?:biri?yani|बिरयानी|బిర్యానీ|ಬಿರಿಯಾನಿ|ബിരിയാണി|বিরিয়ানি|બિરયાની|ਬਿਰਯਾਨੀ|ବିରିୟାନି)/iu,
 chole_masala:/chole|छोले|చోలే|ಛೋಲೆ|ചോല|ছোলে|ছোলা|છોલે|ਛੋਲੇ|ଚୋଲେ/iu,
 butter_naan:/(?:butter|मक्खन|ਮੱਖਣ|ਬਟਰ|बटर|బటర్|ಬೆಣ್ಣೆ|ബട്ടർ|বাটার|બટર|ਬਟਰ|ବଟର)\s*(?:naa?n|नान|నాన్|ನಾನ್|നാൻ|നാന|নান|ਨਾਨ|નાન|ନାନ)/iu,
 tandoori_roti:/tandoori roti|tandoori (?:ರೊಟ್ಟಿ|রুটি)|तंद[ुू]री रोट|తందూరి రొట్టె|ತಂದೂರಿ ರೊಟ್ಟಿ|തന്തൂരൊട്ടി|তন্দুরি রুটি|તંદૂરી રોટ|ਤੰਦੂਰੀ ਰੋਟ|ତନ୍ଦୁର[ିୀ] ରୋଟି/iu
}
const paneer=/paneer|पनीर|పనీర్|ಪನೀರ್|പന്ന?ീർ|പനീർ|পনির|પનીર|ਪਨੀਰ|ପନିର/iu
const pair=/साथ|सोबत|బాగుంట|ಹೊಂದು|ചേര|সাথে|સાથે|ਨਾਲ|ସହିତ/u
const mild=/कम (?:तीख|मसाले)|कमी तिखट|తక్కువ కార|ಕಡಿಮೆ ಖಾರ|എരിവ് കുറ|কম ঝাল|ઓછું તીખ|ਘੱਟ|ਕੱਟ ਮਸਾਲ|କମ୍ ମସଲା/u
const suggest=/सुझा|सुचवा|సూచిం|ಸೂಚಿ|നിർദ്ദേ|প্রস্তাব|સૂચવ|ਸੁਝਾ|ପରାମର୍ଶ/u
const change=/जोड़|डालें|जोडा|टाका|चाहिए|चाहिये|వేయ|చేర్చ|సేర్చ|ಸೇರಿಸ|ചേർക്ക|যোগ কর|ઉમેર|ਸ਼ਾਮ|ਸ਼ਾਮ|ਪਾਓ|शामिल|ਸ਼ਾਮਲ|వేయ|కలపండి|జోడిం|ଯୋଡ଼?|ମିଶା|misantu|वाढा/iu

export function nativeRequest(k,s,text){
 const q=text.normalize('NFC').toLowerCase().replace(/[-,.!?।]/gu,' ').replace(/\s+/g,' ').trim()
 if(!/[ऀ-ൿ]/u.test(q)&&!/misantu|coffeeyum/i.test(q))return
 const ids=Object.keys(food).filter(id=>food[id].test(q))
 const only=id=>ids.length===1&&ids[0]===id
 const explain=field=>({intent:'explain',field,ids})
 const order=operations=>({intent:'order',operations})
 const one=id=>({type:'ADD_ITEM',id,quantity:1})
 if(ids.length&&!only('chole_masala')&&/नहीं|नाही|వద్దు|ಬೇಡ|വേണ്ട|চাই না|નથી|ਨਹੀਂ|ନା /u.test(q))return {intent:'clarify'}
 if(ids.length===1&&/तैयार|तयार|తయారు|ತಯಾರ|തയ്യാറാ|প্রস্তুত|તૈયાર|ਤਿਆਰ|ପ୍ରସ୍ତୁତ/u.test(q))return explain('method')
 if(ids.length===2&&/अंतर|फरक|తేడా|ವ್ಯತ್ಯಾಸ|വ്യത്യാസം|পার্থক্য|તફાવત|ਅੰਤਰ|ପାର୍ଥକ୍ୟ/u.test(q))return explain('flavour')
 if(pair.test(q)&&!change.test(q)){
   if(ids.length===1)return explain('pairings')
   if(!ids.length&&s.options?.length>1)return {intent:'whichDish'}
 }
 const missing=[]
 if(/masala dos|मसाला डो|మసాలా దో|ಮಸಾಲ ದೋ|മസാല ദോ|মসলা দো|મસાલા ઢો|ਮਸਾਲਾ ਡੋ|ମସଲା ଦୋ/u.test(q))missing.push('Masala Dosa')
 if(/filter coffee|फिल्टर कॉफी/u.test(q))missing.push('Filter Coffee')
 if(!ids.length&&missing.length&&!missing.some(name=>k.food.some(d=>d.name===name)))return {intent:'offMenu',missing,language:/coffeeyum/.test(q)?'ml-IN':undefined}
 if(!ids.length&&paneer.test(q)&&suggest.test(q))return {intent:'paneerOptions'}
 if(s.options?.length&&mild.test(q))return {intent:'compare',compareTaste:'mild'}
 if(/^(?:मुझे वो 1 दे दो|నాకు అది ఇవ్వు|ಅದನ್ನು ನನಗೆ ಕೊಡು|അതെനിക്ക് തരൂ|ते मला दे|আমাকে ওটা দাও|મને તે આપો|ਮੈਨੂੰ ਉਹ ਵਾਲਾ ਦਿਓ|ମୋତେ ସେଇଟା ଦିଅ)$/u.test(q))
   return s.suggested?order([one(s.suggested)]):{intent:'whichDish'}
 if(!ids.length&&/cream|मलाई|मलई|క్రీమ|ಕೆನು|കരീമ|ক্রিম|ક્રીમ|ਕਰੀਮੀ|କ୍ରିମ/iu.test(q))return {intent:'recommend',preferences:{flavours:['creamy']}}
 if(/^(?:दोनों जोड़ें|రెండింటినీ కలపండి|2 ನ್ನೂ ಸೇರಿಸಿ|2 ഉം ചേർക്കുക|दोन्ही जोडा|2 টোই যোগ করুন|બંને ઉમેરો|ਦੋਹੇਂ ਸ਼ਾਮਿਲ ਕਰੋ|ଉଭୟଙ୍କୁ ଯୋଡ଼ନ୍ତୁ)$/u.test(q))
   return s.pair?.length===2?order(s.pair.map(one)):{intent:'whichDish'}

 if(/मौसम|हवामान|వాతావరణ|ವಾತಾವರಣ|കാലാവസ്ഥ|আবহাওয়া|હવામાન|ਮੌਸਮ|ପାଣିପାଗ/u.test(q))return {intent:'clarify'}
 if(!ids.length&&/मैंने क्या|मी काय माग|నేను ఏమి order|ನಾನು ಏನು order|ഞാൻ എന്താണ് order|আমি কি order|મેં શું મંગાવ્યું|ਮੈਂ ਕੀ ਮੰਗਵਾਇਆ|ମୁଁ କ'ଣ order/u.test(q))return order([{type:'VIEW_ORDER'}])
 if(!ids.length&&/हल्का|सौम्य|తేలికపాటి|ಸೌಮ್ಯ|സൗമ്യ|হালকা|હળવું|ਹਲਕਾ|ସାମାନ୍ୟ/u.test(q))return {intent:'recommend',preferences:{mild:true}}
 const amount=q.match(/\d+/g)||[]
 if(!ids.length&&amount.length===1&&/भोजन|जेवण|భోజనం|ಊಟ|ഭക്ഷണം|খাবার|ભોજન|ਖਾਣਾ|ଭୋଜନ/u.test(q)&&/₹|rupees|ರೂಪಾಯಿ|രൂപ|টাকা/u.test(q))
   return {intent:'recommend',preferences:{budget:Number(amount[0]),meal:true}}
 const lines=s.order.items
 const subtract=/^(?:1|एक|একটি)\s*(?:हटाओ|हटाएं|काढा|తీసేయండి|ನ್ನು ತೆಗೆದುಹಾಕಿ|നീക്കം ചെയ്യുക|সরান|દૂર કરો|ਹਟਾਓ|ବାହାର କର)$/u.test(q)
 const adjust=/^(?:वास्तव में इसे|నిజానికి దాన్ని|ವಾಸ್ತವವಾಗಿ ಅದನ್ನು|യഥാർത്ഥത്തിൽ അത്|खरं तर ते|আসলে এটাকে|ખરેખર તેને|ਅਸਲ ਵਿੱਚ ਇਸਨੂੰ|ବାସ୍ତବରେ ଏହାକୁ) (\d+)\s*(?:कर दो|చేయండి|ಮಾಡಿ|ആക്കുക|करा|টে করুন|બનાવો|ਕਰੋ|କରନ୍ତୁ)$/u.exec(q)
 if(subtract||adjust){
   if(lines.length!==1)return {intent:'clarify'}
   const quantity=subtract?lines[0].quantity-1:Number(adjust[1])
   return order([{type:subtract&&!quantity?'REMOVE_ITEM':'UPDATE_QUANTITY',id:lines[0].id,quantity}])
 }
 if(only('chole_masala')&&/बजाय|त्याऐवजी|బదులుగా|ಬದಲಿಗೆ|മനസ്സ് മാറ്റി|বরং|બદલે|ਬਜਾਏ|ବଦଳରେ/u.test(q)&&!amount.length)
   return lines.length===1?order([{type:'REMOVE_ITEM',id:lines[0].id},one(ids[0])]):{intent:'clarify'}
 if(/(?:नहीं|मत |नको|కాదు|ಬೇಡ|വേണ്ട|না |ਨਹੀਂ|ନା |न हट|हटाओ|रद्द|remove|cancel|without|instead|exclude|do not)/u.test(q))return {intent:'clarify'}
 if(!ids.length||/[?]/.test(text)||/नको|मत |వద్దు|ಬೇಡ|വേണ്ട|না |નથી|ਨਹੀਂ|ନା |हट|remove|cancel|बिना|without|₹|allerg|instead|price|कितन|किती|ఎంత|ಎಷ್ಟು|എത്ര|কত|કેટલ|ਕਿੰਨ|କେତେ/u.test(q))return
 if(missing.length||/\b(?:without|except|only|no|don't|extra|customize)\b|बिना|को छोड़|छोड़कर|शिवाय|లేకుండా|ಇಲ್ಲದೆ|ഇല്ലാതെ|ছাড়া|વગર|ਬਿਨਾਂ|ବିନା/u.test(q))return
 if(!change.test(q)&&!/कृपया|दीजिए|द्या|కావాలి|ಕೊಡಿ|ਦਿਓ|దయచేసి|വേണം|দিন|જોઈએ|please|ଦିଅନ୍ତୁ/u.test(q))return
 // Bind quantities to the following dish, never to catalog position.
 const sorted=ids.map(id=>({id,at:q.search(food[id])})).sort((a,b)=>a.at-b.at)
 // Do not default a spoken count to one when the recognizer keeps number words.
 if(/(?:दो |तीन |दोन |రెండు|ಮೂರು|ಎರಡು|രണ്ട്|দুই|બે |ਦੋ |ଦୁଇ)/u.test(q))return
 const operations=[]
 let start=0
 for(const {id,at} of sorted){
   const part=q.slice(start,at)
   const counts=part.match(/\d+|ഒരു|ఒక|একটি|ಒಂದು|ଗୋଟିଏ|एक/gu)||[]
   if(counts.length>1||(!counts.length&&ids.length>1))return
   operations.push({...one(id),quantity:counts.length?(/^\d+$/.test(counts[0])?Number(counts[0]):1):1})
   start=at
 }
 if(/\d/.test(q.slice(start)))return
 return order(operations)
}
export function explicitSend(text){
 const q=text.toLowerCase().replace(/[,.!।-]/g,' ').replace(/\s+/g,' ').trim()
 return /^(?:हाँ मेरा (?:order|ऑर्डर) भेज (?:दो|दियो)|సరే నా order ను పంపండి|ಹೌದು ನನ್ನ order ಕಳುಹಿಸಿ|ശരി എന്റെ order അയക്കൂ|होय माझी order पाठवा|হ্যাঁ আমার order টি পাঠিয়ে দিন|હા મારો order મોકલો|ਹਾਂ ਮੇਰਾ order ਭੇਜ ਦਿਓ|ହଁ ମୋର order ପଠାନ୍ତୁ)$/u.test(q)
}
