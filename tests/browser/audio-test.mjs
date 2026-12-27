import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'msedge',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 p.on('pageerror',console.error)
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5173')
 await p.click('#welcome button')
 console.log(await p.evaluate(async()=>{
   const {audioManager}=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/src/diner/audio.js')).name)
   const device=navigator.mediaDevices,request=device.getUserMedia.bind(device)
   let track
   device.getUserMedia=async opts=>{
     const stream=await request(opts)
     track=stream.getAudioTracks()[0]
     return stream
   }
   const ctx=new AudioContext(),cancel=new AbortController()
   let done
   const capture=new Promise(resolve=>done=resolve)
   const manager=audioManager(ctx,cancel.signal,done)
   await manager.enable()
   manager.listening(true);setTimeout(()=>track.enabled=false,2100)
   const sample=await Promise.race([capture,new Promise(resolve=>setTimeout(resolve,5500))])
   track.enabled=true;manager.listening(false)
   if(track.enabled)throw Error('mute failed')
   cancel.abort();await ctx.close()
   if(track.readyState!=='ended')throw Error('cleanup failed')
   return {track:track.readyState,wav:sample&&await sample.slice(0,4).text(),bytes:sample?.size}
 }))
}finally{await browser.close()}
