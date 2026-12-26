import {state as s,blank,catalog,change,summary} from './orders.js'
import {audioManager} from './audio.js'
import {updateOrderScreen} from './displays.js'

export function assistant(close,ctx){
 const id=s.currentTableId,controller=new AbortController(),signal=controller.signal
 s.currentOrder=blank(id)
 let mock,muted=true,busy=false,lang='hi-IN',retry
 const history=[],ui=document.createElement('aside')
 ui.innerHTML=`<header><strong>DESI DHABA</strong><button aria-label="Close">×</button></header>
 <h2>Your voice waiter</h2><small>Table ${id}</small>
 <div class="orb">III</div><b role="status">Connecting…</b>
 <div class="chat" aria-live="polite"></div>
 <section class="cart"><strong>Your order</strong><div></div><p></p></section>
 <div class="actions"><select aria-label="Choose dish"></select><button>Add</button></div>
 <form><input aria-label="Message" placeholder="Type your request…" maxlength="800" required><button>Send</button></form>
 <button class="review">Review order</button>
 <div class="actions"><button class="mic">Enable mic</button><button class="retry" hidden>Retry</button><button class="end">End</button></div>`
 document.body.append(ui)
 const el=q=>ui.querySelector(q),chat=el('.chat'),select=el('select'),input=el('input')
 const audio=audioManager(ctx,signal,blob=>turn(blob))
 el('header button').onclick=el('.end').onclick=close
 for(const item of catalog)select.add(new Option(item.name+' · ₹'+item.unitPrice,item.id))
 const status=text=>el('b').textContent=text
 function say(role,content){
   history.push({role,content})
   const row=document.createElement('div')
   row.textContent=(role==='user'?'You · ':'Waiter · ')+content
   chat.append(row);chat.scrollTop=chat.scrollHeight
 }
 async function api(route,data){
   const raw=data instanceof Blob
   const response=await fetch('/api/'+route,{method:data?'POST':'GET',signal:AbortSignal.any([signal,AbortSignal.timeout(26000)]),
     headers:data?{'Content-Type':raw?'audio/wav':'application/json'}:{},body:raw?data:JSON.stringify(data)})
   if(!response.ok)throw Error('Connection failed')
   return route==='speak'?response:response.json()
 }
 function render(){
   const order=s.currentOrder,rows=el('.cart div')
   rows.textContent=order.items.length?'':'No items added yet'
   for(const item of order.items){
     const row=document.createElement('div')
     row.textContent=item.name+' ×'+item.quantity+' · ₹'+item.quantity*item.unitPrice
     for(const delta of [-1,1]){
       const button=document.createElement('button')
       button.textContent=delta>0?'+':'−'
       button.onclick=()=>act({type:item.quantity+delta?'UPDATE_QUANTITY':'REMOVE_ITEM',id:item.id,quantity:item.quantity+delta})
       row.append(button)
     }
     rows.append(row)
   }
   el('.cart p').textContent='Total   ₹'+order.total
   el('.review').textContent=order.status==='pending_confirmation'?'Confirm order':'Review order'
   el('.review').hidden=!order.items.length||!!s.confirmedOrders[id]
   for(const b of ui.querySelectorAll('button:not(header button,.end,.retry)'))b.disabled=busy||mock===undefined||!!s.confirmedOrders[id]
   el('.mic').hidden=!!mock
   el('.mic').textContent=muted?'Enable mic':'Mute'
   el('.retry').hidden=!retry
 }
 function ready(){
   if(signal.aborted)return
   busy=false;s.isSpeaking=false
   audio.listening(!muted&&!mock&&!retry&&!s.confirmedOrders[id])
   ui.classList.toggle('pulse',s.isListening)
   if(!retry)status(s.confirmedOrders[id]?'Order confirmed':s.currentOrder.status==='pending_confirmation'?'Awaiting confirmation…':mock?'Development mock · Text only':s.isListening?'Listening…':'Mic off · Type or enable mic')
   render()
 }
 function fail(fn,message='Connection failed'){
   if(signal.aborted)return
   retry=fn;status(message);ready()
 }
 function pause(){
   busy=true;retry=null;audio.listening(false);ui.classList.remove('pulse');render()
 }
 async function speak(text){
   if(signal.aborted)return
   pause()
   try{
     if(!mock){
       s.isSpeaking=true;status('Speaking…');ui.classList.add('pulse')
       await audio.play(await api('speak',{text,language:lang}))
       await new Promise(resolve=>setTimeout(resolve,250))
     }
     if(signal.aborted)return
     ready()
     if(s.confirmedOrders[id])setTimeout(()=>{if(!signal.aborted)close()},1500)
   }catch{fail(()=>speak(text),s.confirmedOrders[id]?'Order confirmed · Audio failed':'Voice playback failed')}
 }
 function answer(text){say('assistant',text);return speak(text)}
 function apply(operations,reply){
   if(signal.aborted||s.confirmedOrders[id])return
   let order=change(s.currentOrder,operations)
   if(order.status==='confirmed'){
     s.confirmedOrders[id]=order
     updateOrderScreen(id,{items:order.items,status:'Order received'})
     reply=lang==='hi-IN'?'धन्यवाद जी! आपका ऑर्डर किचन में भेज दिया है।':'Thank you! Your order has been sent to the kitchen.'
   }else if(order.items.length&&(operations.length||order.status==='pending_confirmation')){
     order.status='pending_confirmation'
     reply=summary(order,lang)
   }
   s.currentOrder=order
   return answer(reply)
 }
 function act(op){
   if(busy||signal.aborted||s.confirmedOrders[id])return
   try{apply([op],'Your order is empty.')}catch{status('Please check the quantity.')}
 }
 el('.actions button').onclick=()=>act({type:'ADD_ITEM',id:select.value,quantity:1})
 el('.review').onclick=()=>act({type:s.currentOrder.status==='pending_confirmation'?'CONFIRM_ORDER':'REQUEST_CONFIRMATION'})
 el('.retry').onclick=()=>retry?.()
 el('.mic').onclick=async()=>{
   pause()
   try{
     if(muted)await audio.enable()
     muted=!muted;ready()
   }catch{muted=true;fail(()=>el('.mic').click(),'Microphone permission required')}
 }
 function demo(text){
   const q=text.toLowerCase()
   let operations=[]
   if(/^(yes|confirm|haan|हाँ|हां)[.!। ]*$/u.test(q))operations=[{type:'CONFIRM_ORDER'}]
   else if(/^(clear|cancel)$/.test(q))operations=[{type:'CLEAR_ORDER'}]
   else for(const food of [...catalog].sort((a,b)=>q.indexOf(a.name.toLowerCase())-q.indexOf(b.name.toLowerCase()))){
     const pos=q.indexOf(food.name.toLowerCase())
     if(pos<0)continue
     const quantity=Number(q.slice(0,pos).match(/(\d+)\s*$/)?.[1]||1)
     operations.push({id:food.id,quantity,type:/remove|hata/.test(q)?'REMOVE_ITEM':/change|set/.test(q)?'UPDATE_QUANTITY':'ADD_ITEM'})
   }
   return {language:'en-IN',operations,reply:operations.length?'Your order is empty.':'Try “3 Butter Naan, 1 Dal Makhani, 1 Sweet Lassi” or use the menu below.'}
 }
 async function turn(input){
   if(busy||signal.aborted||s.confirmedOrders[id])return
   pause();status('Understanding…')
   let text=input
   try{
     if(input instanceof Blob)text=(await api('listen',input)).transcript?.trim()
     if(signal.aborted)return
     if(!text){ready();return}
     const result=mock?demo(text):await api('chat',{text,history:history.slice(-12),order:s.currentOrder})
     if(signal.aborted)return
     lang=result.language
     say('user',text)
     if(result.operations.some(o=>o.type==='CONFIRM_ORDER')&&
       (!/^(yes( please)?|confirm( order)?|place (it|the order)|go ahead|haan( ji)?|हाँ( जी)?|हां( जी)?|जी हाँ|ठीक है|कर दो|पक्का)[.!। ]*$/iu.test(text.trim())||s.currentOrder.status!=='pending_confirmation')){
       return answer(lang==='hi-IN'?'पुष्टि के लिए हाँ बोलें या बटन दबाएँ।':'Review the order and say yes or use the confirmation button.')
     }
     apply(result.operations,result.reply)
   }catch{fail(()=>text instanceof Blob?ready():turn(text))}
 }
 el('form').onsubmit=e=>{e.preventDefault();if(mock!==undefined&&!busy&&input.value.trim()){turn(input.value.trim());input.value=''}}
 async function connect(){
   pause()
   try{
     const mode=await api('mode')
     if(signal.aborted)return
     mock=mode.mock
     el('strong').textContent=mock?'DEVELOPMENT MOCK':'SARVAM AI'
     if(mock){lang='en-IN';input.placeholder='Try 3 Butter Naan'}
     answer('Namaste ji! Desi Dhaba mein aapka swagat hai. Aaj kya khana pasand karenge?')
   }catch{fail(connect)}
 }
 connect()
 return ()=>{
   controller.abort();s.isSpeaking=s.isListening=false;s.currentOrder=null
   ui.classList.add('leaving');setTimeout(()=>ui.remove(),240)
 }
}
