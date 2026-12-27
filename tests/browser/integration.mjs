import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
process.env.SARVAM_API_KEY=''
process.env.KITCHEN_PASSWORD=randomUUID()
const server=await createServer({server:{port:5197,strictPort:true,host:'127.0.0.1',watch:null},logLevel:'error'})
await server.listen()
const base=process.env.TEST_URL='http://127.0.0.1:5197'
try{
 assert.equal((await fetch(base+'/api/staff')).status,401)
 assert.equal((await fetch(base+'/api/staff',{method:'POST'})).status,401)
 const browser=await chromium.launch({channel:'msedge'})
 try{
   const p=await browser.newPage()
   p.setDefaultTimeout(5000)
   p.on('pageerror',console.error)
   await p.goto(base+'/kitchen')
   await p.fill('input[type=password]',process.env.KITCHEN_PASSWORD)
   await p.click('#login button')
   const first=p.locator('tbody tr').first()
   await first.locator('input').first().uncheck()
   await first.getByText('Save').click()
   await p.getByText('Saved.').waitFor()
   const snapshot=async()=> (await fetch(base+'/api/staff',{headers:{Authorization:'Bearer '+process.env.KITCHEN_PASSWORD}})).json()
   assert.equal((await snapshot()).stock[0].available,false)
   await first.locator('input').first().check()
   await first.getByText('Save').click()
   await p.waitForTimeout(400)
   assert.equal((await snapshot()).stock[0].available,true)
   console.log('Staff access and edits passed')
   await import('./audio-test.mjs')
   await import('./flow.mjs')
   await p.bringToFront();await p.reload();await p.fill('input[type=password]',process.env.KITCHEN_PASSWORD);await p.click('#login button')
   await p.locator('article').filter({hasText:'Table 01'}).getByText('Reject').click()
   await p.getByText('Table 01 · Rejected').waitFor()
   for(const step of ['Accept','Preparing','Ready','Served'])await p.locator('article').filter({hasText:'Table 02'}).getByRole('button',{name:step,exact:true}).click()
   await p.waitForTimeout(500)
   const result=await (await fetch(base+'/api/screens')).json()
   assert.equal(result['01'].status,'Rejected');assert.equal(result['02'].status,'Served')
   await p.screenshot({path:'dashboard.jpg'})
   console.log('Staff order workflow passed')
 }finally{await browser.close()}
}finally{await server.close()}
