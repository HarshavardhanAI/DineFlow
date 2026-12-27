import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {blank,change} from '../../shared/orders.js'
assert.throws(()=>change(blank('01'),[{type:'CONFIRM_ORDER'}]))
assert.throws(()=>change(blank('01'),[{type:'ADD_ITEM',id:'bad',quantity:2}]))
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const p=await browser.newPage({viewport:{width:1280,height:720}})
p.setDefaultTimeout(6500)
const errors=[]
p.on('pageerror',e=>{errors.push(e);console.log(e)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text())})
const wait=ms=>p.waitForTimeout(ms)
const snap=path=>p.screenshot({path:path+'.jpg',quality:92})
const key=k=>p.keyboard.press(k)
const lock=async()=>{if(!await p.evaluate(()=>!!document.pointerLockElement))await p.click('#welcome button');await wait(180)}
try{
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173')
 await lock()
 await p.evaluate(async()=>{
  const load=name=>import(performance.getEntriesByType('resource').find(r=>r.name.includes((name==='orders'?'/src/':'/src/scene/')+name+'.js')).name)
  window.cam=(await load('model')).scene.children.find(o=>o.isCamera)
  window.faces=(await load('furniture')).targets
  window.s=(await load('orders')).state
 })
 for(const [x,z,id,index] of [[-3.2,3.6,'01',0],[2.64,3,'02',1],[3.56,3,'02',2]]){
   await p.evaluate(([x,z,index])=>{cam.position.set(x,1.65,z);cam.lookAt(faces[index].position)},[x,z,index])
   await p.mouse.click(640,360);await wait(120)
   assert(!await p.evaluate(()=>s.isScanning))
   await key('e');await wait(650)
   assert.equal(await p.evaluate(()=>s.currentTableId),id)
   const target=async()=>{
     await p.evaluate(i=>cam.lookAt(faces[i].position),index)
     await p.waitForSelector('body.aim')
     await p.mouse.dblclick(640,360)
   }
   await target()
   if(!index){
     await wait(550);await key('Escape');await wait(850)
     assert(!await p.evaluate(()=>s.isPhoneVisible));await lock();await target()
     await wait(1720);await snap('scanner')
   }
   await p.waitForSelector('aside')
   await p.getByText('DEVELOPMENT MOCK',{exact:true}).waitFor()
   if(index===1){
     await p.click('.actions button')
     await p.click('.cart button:first-of-type');await p.waitForFunction(()=>s.currentOrder.items.length===0);assert.equal(await p.evaluate(()=>s.currentOrder.items.length),0);await p.click('.end');await wait(850)
     assert(!await p.evaluate(()=>s.confirmedOrders['02']))
   }else{
     await p.fill('aside input',index?'2 Butter Naan':'3 Butter Naan, 1 Dal Makhani, 1 Sweet Lassi')
     await key('Enter');await wait(200)
     await p.click('.cart button:nth-of-type(2)')
     await p.click('.cart button:first-of-type')
     await p.waitForFunction(n=>s.currentOrder.total===n,index?100:400);await snap('waiter'+id)
     assert.equal(await p.evaluate(()=>s.currentOrder.total),index?100:400)
     assert(!await p.evaluate(id=>s.confirmedOrders[id],id))
     await p.click('.review');await wait(2400)
     assert.equal(await p.evaluate(()=>s.confirmedOrders['01'].total),400)
     await lock();await snap('confirmed'+id)
     assert.equal(await p.evaluate(id=>s.confirmedOrders[id].total,id),index?100:400)
   }
   await lock();await key('Space');await wait(650)
   assert(!await p.evaluate(()=>s.isSeated))
   console.log('passed',index)
 }
 assert.equal(errors.length,0)
}finally{await snap('last');await browser.close()}
