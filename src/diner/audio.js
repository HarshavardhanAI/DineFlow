import {state} from '../orders.js'
function wav(parts,rate){
 const step=rate/16000,size=parts[0].length,n=Math.floor(parts.length*size/step)
 const b=new ArrayBuffer(44+2*n),v=new DataView(b)
 const label=(at,str)=>[...str].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)))
 label(0,'RIFF');v.setUint32(4,b.byteLength-8,true);label(8,'WAVEfmt ')
 for(const [i,x] of [[16,16],[24,16000],[28,32000],[40,n*2]])v.setUint32(i,x,true)
 for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,x,true)
 label(36,'data')
 for(let i=0;i<n;i++){
   const p=Math.floor(i*step)
   v.setInt16(44+i*2,Math.max(-1,Math.min(1,parts[Math.floor(p/size)][p%size]))*32767,true)
 }
 return new Blob([b],{type:'audio/wav'})
}
export function audioManager(ctx,signal,receive){
 let stream,gate,source,player,url
 function listening(on){
   state.isListening=!!(on&&gate)
   gate?.port.postMessage(state.isListening)
   stream?.getTracks().forEach(t=>t.enabled=state.isListening)
 }
 function cleanup(){
   player?.pause();player?.removeAttribute('src')
   if(url)URL.revokeObjectURL(url)
   player=url=null
 }
 signal.addEventListener('abort',()=>{
   listening(false);cleanup();gate?.disconnect();source?.disconnect()
   stream?.getTracks().forEach(t=>t.stop())
 })
 return {listening,async enable(){
   if(gate)return
   await ctx.resume()
   await ctx.audioWorklet.addModule(new URL('./capture.js',import.meta.url))
   signal.throwIfAborted()
   stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
   if(signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
   gate=new AudioWorkletNode(ctx,'speech-gate')
   source=ctx.createMediaStreamSource(stream)
   source.connect(gate);gate.connect(ctx.destination)
   gate.port.onmessage=e=>{if(state.isListening&&!signal.aborted)receive(wav(e.data,ctx.sampleRate))}
 },async play(response){
   const audio=player=new Audio()
   let finish
   const done=new Promise((resolve,reject)=>{
     audio.onended=resolve;audio.onerror=reject
     finish=resolve;signal.addEventListener('abort',resolve,{once:true})
   })
   done.catch(()=>{})
   try{
     if(window.MediaSource?.isTypeSupported('audio/mpeg')){
       const media=new MediaSource()
       const open=new Promise(resolve=>media.onsourceopen=resolve)
       audio.src=url=URL.createObjectURL(media)
       await Promise.race([open,done]);signal.throwIfAborted()
       const buffer=media.addSourceBuffer('audio/mpeg')
       const reader=response.body.getReader()
       let started=false
       while(true){
         const chunk=await reader.read()
         if(chunk.done)break
         await Promise.race([done,new Promise((resolve,reject)=>{
           buffer.onupdateend=resolve;buffer.onerror=reject;buffer.appendBuffer(chunk.value)
         })])
         if(!started){audio.play().catch(()=>audio.onerror?.());started=true}
       }
       media.endOfStream()
     }else{
       const blob=await response.blob();signal.throwIfAborted()
       audio.src=url=URL.createObjectURL(blob);await audio.play()
     }
     await done
   }finally{signal.removeEventListener("abort",finish);cleanup()}
 }}
}
