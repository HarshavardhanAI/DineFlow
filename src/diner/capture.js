class SpeechGate extends AudioWorkletProcessor {
 constructor(){
   super()
   this.reset()
   this.port.onmessage=e=>{this.reset();this.enabled=e.data}
 }
 reset(){this.parts=[];this.silence=0;this.active=false}
 process(inputs){
   const x=inputs[0][0]
   if(!this.enabled||!x)return true
   let energy=0
   for(const sample of x)energy+=sample*sample
   this.parts.push(x.slice())
   if(energy/x.length>.00036){this.active=true;this.silence=0}
   else this.silence+=x.length
   if(!this.active&&this.parts.length*x.length>sampleRate*.24)this.parts.shift()
   if(this.active&&(this.silence>sampleRate*1.25||this.parts.length*x.length>sampleRate*18)){
     this.enabled=false
     this.port.postMessage(this.parts);this.reset()
   }
   return true
 }
}
registerProcessor('speech-gate',SpeechGate)
