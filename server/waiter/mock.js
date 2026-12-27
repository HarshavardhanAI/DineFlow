import {confirms} from './rules.js'
export function mock(s,text,k){
 const q=text.toLowerCase(),preferences={},operations=[]
 let language=/[\u0b80-\u0bff]|tamil|venum/.test(q)?'ta-IN':/[\u0900-\u097f]|chahiye|batao|haan|hindi/.test(q)?'hi-IN':/english|[a-z]/.test(q)?'en-IN':s.language
 const foods=k.food.map(d=>({...d,pos:Math.min(...[d.name,...d.regionalNames].map(n=>q.indexOf(n.toLowerCase())).filter(x=>x>=0))})).filter(d=>isFinite(d.pos)).sort((a,b)=>a.pos-b.pos)
 const ids=foods.map(d=>d.id)
 const amount=q.match(/(?:₹|under|budget|with|have|below|within|rs\.?)\s*₹?\s*(\d+)/)
 if(amount)preferences.budget=Number(amount[1])-Number(/under|below/.test(q))
 if(/two people|for two|we are two|2 people/.test(q))preferences.people=2
 if(/meal|lunch|dinner/.test(q))preferences.meal=true
 if(/cheapest/.test(q))preferences.cheapest=true
 if(/mild|non.spicy|not (too )?spicy|कम तीखा|காரம் வேண்டாம்/.test(q))preferences.mild=true
 if(/vegan|vegetarian|jain|dairy-free/.test(q))preferences.diet=[q.match(/vegan|vegetarian|jain|dairy-free/)[0]]
 if(/no onion|no garlic/.test(q))preferences.avoid=[q.includes('onion')?'onion':'garlic']
 const preferenceText=foods.reduce((v,d)=>v.replace(d.name.toLowerCase(),''),q)
 const flavours=['creamy','smoky','buttery','savoury','tangy','sweet'].filter(x=>preferenceText.includes(x))
 if(flavours.length)preferences.flavours=flavours
 let intent='clarify',field='description'
 if(confirms(q)){intent='order';operations.push({type:'CONFIRM_ORDER'})}
 else if(/^(clear|cancel)/.test(q)){intent='order';operations.push({type:'CLEAR_ORDER'})}
 else if(/staff|chef|complain|unhappy|too long/.test(q))intent='staff'
 else if(/minutes|how long|prep time/.test(q))intent='time'
 else if(/available|in stock/.test(q))intent='availability'
 else if(/ingredients?|allergens?/.test(q)){intent='explain';field=q.includes('allergen')?'allergens':'ingredients'}
 else if(/how .* (prepared|made|cooked)|preparation|describe|tell me about|what goes with|pair with/.test(q)){
   intent='explain';field=/goes with|pair with/.test(q)?'pairings':/describe|tell me about/.test(q)?'description':'method'
 }
 else if(/taste|flavou?r|ingredients?|spice level|price|pairings?|serving|difference|சுவை|स्वाद/.test(q)){
   intent='explain';field=/ingredient/.test(q)?'ingredients':/spice level/.test(q)?'spiceLevel':/price/.test(q)?'price':/pair/.test(q)?'pairings':/serving/.test(q)?'servingSize':'flavour'
 }else if(/recommend|suggest|under|budget|meal|சாப்பிட|பரிந்துரை|सुझा/.test(q)||Object.keys(preferences).length)intent='recommend'
 else if(foods.length&&!q.includes('?')){
   intent='order'
   for(const {id,pos} of foods)operations.push({id,quantity:Number(q.slice(0,pos).match(/(\d+)\s*$/)?.[1]||1),type:/remove|hata/.test(q)?'REMOVE_ITEM':/change|set/.test(q)?'UPDATE_QUANTITY':'ADD_ITEM'})
 }
 return {intent,ids,preferences,operations,language,field}
}
