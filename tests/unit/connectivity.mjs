import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import {once} from 'node:events'
import {createApi} from '../../server/api.js'
import {Kitchen} from '../../server/domain/kitchen.js'
import {converse} from '../../server/conversation.js'

test('recommendations respect constraints locally without editing the cart',async()=>{
 const kitchen=new Kitchen()
 const queries=[
 ['I am hungry, what would you personally recommend for dinner for 250 rupees?',/Roti.*₹180/,/₹3\d\d/],
 ['naan kooda saapda kaaram kammiya gravy suggest pannunga',/Dal Makhani/,/Kadai Paneer|Butter Naan/],
 ['I like a kick but nothing creamy. What would you pick?',/Kadai Paneer|Chole Masala/,/Lassi|Dal Makhani/],
 ['Suggest a refreshing drink after a spicy lunch',/Lime Soda/,/Biryani/]]
 for(const [text,expected,excluded] of queries){
   const s=kitchen.open('01')
   const result=await converse(kitchen,s,{text})
   assert.match(result.reply,expected);assert.doesNotMatch(result.reply,excluded)
   assert.equal(s.order.total,0)
 }
})

test('HTTP links voice, waiter, review, kitchen, staff and table screens',async t=>{
 process.env.KITCHEN_PASSWORD='offline-test'
 const calls=[],spoken=[]
 const transport=async(url,{body})=>{
   const route=new URL(url).pathname
   calls.push(route)
   if(route==='/speech-to-text'){
     assert.equal(body.get('language_code'),'ta-IN')
     return Response.json({transcript:'Add Dal Makhani',language_code:'en-IN'})
   }
   const data=JSON.parse(body)
   if(route==='/text-to-speech/stream'){spoken.push(data.text);return new Response('audio')}
   if(route==='/translate')return Response.json({translated_text:'வணக்கம்'})
   assert.equal(route,'/v2/chat/completions')
   assert.equal(data.model,'sarvam-105b')
   assert.ok(data.tools.some(t=>t.function.name==='menu'))
   const last=data.messages.at(-1)
   const tool=(name,args)=>({tool_calls:[{id:'id1',type:'function',function:{name,arguments:JSON.stringify(args)}}]})
   if(last.role==='tool'){
     assert.equal(last.tool_call_id,'id1')
     assert.equal(JSON.parse(last.content)[0].price,180)
     return Response.json({choices:[{message:{content:'{"reply":"The dal costs ₹180.","language":"en-IN"}'}}]})
   }
   const message=last.content==='Add Dal Makhani'
     ?tool('edit_cart',{operations:[{type:'ADD_ITEM',id:'dal_makhani',quantity:1}]})
     :tool('menu',{ids:['dal_makhani']})
   return Response.json({choices:[{message}]})
 }
 const app=express().use('/api',createApi({key:'fake',transport}))
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const request=(route,data,headers={})=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{method:data?'POST':'GET',headers:{'content-type':'application/json',...headers},body:data instanceof Buffer?data:JSON.stringify(data)})
 const {session}=await (await request('session',{seat:'seat_01'})).json()
 const {transcript}=await (await request('listen?language=ta-IN',Buffer.from('RIFFtest'),{'content-type':'audio/wav'})).json()
 const turn=(revision,text)=>request('turn',{session,revision,text,requestId:'test'+revision})
 const price=await (await turn(0,'What would the dal set me back?')).json()
 assert.match(price.reply,/180/)
 const draft=await (await turn(1,transcript)).json()
 assert.equal(draft.order.total,180)
 assert.equal((await request('screens').then(r=>r.json()))['02'],null)
 const sent=await (await turn(2,'confirm')).json()
 assert.equal(sent.receipt.tableId,'02')
 assert.equal((await (await turn(2,'confirm')).json()).receipt.id,sent.receipt.id)
 assert.equal((await request('staff')).status,401)
 const auth={authorization:'Bearer offline-test'}
 const staff=await (await request('staff',undefined,auth)).json()
 assert.equal(staff.orders.length,1)
 assert.equal(staff.stock.find(d=>d.id==='dal_makhani').remainingPortions,11)
 assert.equal((await request('staff',{kind:'order',id:sent.receipt.id,status:'Accepted'},auth)).status,204)
 assert.equal((await (await request('screens')).json())['02'].status,'Accepted')
 for(const [language,text,expected] of [
   ['ta-IN','1 × Paneer + 1 x Chole ₹340','Paneer மற்றும் Chole முந்நூற்று நாற்பது ரூபாய்'],
   ['ta-IN','₹240, ₹270, ₹390, ₹610','இருநூற்று நாற்பது ரூபாய், இருநூற்று எழுபது ரூபாய், முந்நூற்று தொண்ணூறு ரூபாய், அறுநூற்று பத்து ரூபாய்'],
   ['en-IN','1X Paneer + 2 × Naan. Total ₹320.','Paneer and 2 Naan. Total three hundred twenty rupees.']
 ]){
   assert.equal(await (await request('speak',{text,language})).text(),'audio')
   assert.equal(spoken.at(-1),expected)
 }
 assert.equal(await (await request('speak',{text:sent.reply,language:'en-IN'})).text(),'audio')
 assert.equal(calls.filter(x=>x==='/v2/chat/completions').length,3)
})