import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',console.error)
page.on('console',m=>console.log(m.text()))
await page.goto(process.env.TEST_URL||'http://127.0.0.1:5173')
await page.keyboard.press('F3')
await page.waitForTimeout(2800)
console.log(await page.locator('pre').textContent())
await page.keyboard.press('F3');await page.screenshot({path:'welcome.jpg'})
await page.click('button')
await page.waitForTimeout(400)
console.log('locked',await page.evaluate(()=>!!document.pointerLockElement))
await page.keyboard.down('w')
await page.waitForTimeout(2450)

await page.screenshot({path:'inside.jpg'})
await page.waitForTimeout(2600)
await page.keyboard.up('w')
const z=await page.evaluate(async()=> (await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/src/scene/model.js')).name)).scene.children.find(o=>o.isCamera).position.z)
console.log('counter',z)
if(z< -1.901||z> -1.7)throw Error('counter collision')
for(const [x,z,label,sx,sz] of [[2.64,3,'chair',2.64,2.12],[3.56,3,'chair',3.56,2.12],[-3.2,3.6,'cot',-3.2,2.35]]){
 await page.evaluate(async ([x,z])=>{
   const model=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/src/scene/model.js')).name)
   window.cam=model.scene.children.find(o=>o.isCamera)
   cam.position.set(x,1.65,z)
 },[x,z])
 await page.getByText('Sit down to place an order').waitFor({timeout:2500})
 await page.keyboard.press('e')
 await page.locator('output').filter({hasText:'Space to stand'}).waitFor({timeout:2500})
 await page.screenshot({path:label+x+'.jpg',quality:94})
 await page.keyboard.down('w');await page.waitForTimeout(150);await page.keyboard.up('w')
 if(!await page.evaluate(([x,z])=>Math.abs(cam.position.x-x)+Math.abs(cam.position.z-z)<.001&&cam.position.y===1.21,[sx,sz]))throw Error('seat')
 await page.keyboard.press('Space');await page.waitForTimeout(700)
 if(!await page.evaluate(([x,z])=>cam.position.x===x&&cam.position.z===z&&cam.position.y===1.65,[x,z]))throw Error('stand')
 console.log(label,x,'passed')
}
await page.evaluate(async()=>{
 const load=name=>import(performance.getEntriesByType('resource').find(r=>r.name.includes((name==='orders'?'/src/':'/src/scene/')+name+'.js')).name)
 const {updateOrderScreen:update}=await load('displays')
 const {scene}=await load('model')
 const screens=scene.children.filter(o=>o.material?.map?.image.width===768&&o.material.map.image.height===432)
 if(screens.length!==2)throw Error('TV count')
 const [a,b]=screens.map(o=>o.material.map)
 const data={items:[{name:'Butter Naan',quantity:2},{name:'Dal Makhani',quantity:1},{name:'Sweet Lassi',quantity:1}],status:'Preparing'}
 const va=a.version,vb=b.version
 update('01',data)
 if(a.version!==va+1||b.version!==vb||update('01',data))throw Error('TV 01')
 update('02',{...data,status:'Ready'})
 if(a.version!==va+1||b.version!==vb+1)throw Error('TV 02')
 update('01');update('02')
})
await page.evaluate(()=>document.exitPointerLock())
await page.getByText('Resume').waitFor({timeout:3000})
await page.check('input')
console.log('low width',await page.locator('canvas').getAttribute('width'))
}finally{await browser.close()}



