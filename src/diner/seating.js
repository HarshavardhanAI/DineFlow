import {Vector3,Quaternion,Raycaster,Vector2} from 'three'
import {objects,scene} from '../scene/model.js'
import {targets} from '../scene/furniture.js'
import {state as s} from '../orders.js'
import {phone} from './phone.js'
import {assistant} from './waiter.js'

export function seatingControls(camera,controls){
 const seats=Object.values(objects).filter(o=>o.userData.seat)
 const origin=new Vector3(),rotation=new Quaternion(),from=new Vector3(),start=new Quaternion(),to=new Vector3(),end=new Quaternion()
 const hint=document.createElement('output'),welcome=document.querySelector('#welcome')
 document.body.append(hint)
 const device=phone(camera),ray=new Raycaster(),center=new Vector2()
 ray.far=2.1
 const obstacles=scene.children.filter(m=>m.isInstancedMesh&&!m.material.transparent)
 let elapsed=0,target=null,closing=false,stop,ctx,closeY,aim,returnView=new Quaternion()
 function nearest(){
   let best=null,distance=.95**2
   for(const {userData:p,name} of seats){
     const dx=Math.max(0,Math.abs(camera.position.x-p.x)-p.seat.halfWidth)
     const dz=Math.max(0,Math.abs(camera.position.z-p.z)-p.seat.halfDepth)
     if(dx*dx+dz*dz<distance){best={...p,name};distance=dx*dx+dz*dz}
   }
   return best
 }
 function pick(){
   camera.updateMatrixWorld()
   ray.setFromCamera(center,camera)
   const hit=ray.intersectObjects(targets,false)[0]
   if(!hit||hit.object.userData.tableId!==s.currentTableId)return null
   const blocker=ray.intersectObjects(obstacles,false)[0]
   return blocker&&blocker.distance<hit.distance-.001?null:hit.object
 }
 function highlight(m){
   for(const face of targets)face.children[0].visible=face===m
   document.body.classList.toggle('aim',!!m)
 }
 function close(){
   if(!s.isPhoneVisible||closing)return
   closing=true;elapsed=0;closeY=device.group.position.y
   stop?.();stop=null;ctx?.close();ctx=null
   s.isVoiceSessionActive=s.isScanning=false
   start.copy(camera.quaternion)
   if(!controls.isLocked&&navigator.userActivation.isActive&&document.hasFocus())controls.lock()
 }
 controls.addEventListener('unlock',()=>{if(s.isScanning)close()})
 addEventListener('keydown',e=>{
   if(e.code==='Escape'){close();return}
   if(e.repeat||!controls.isLocked||s.transition||s.isPhoneVisible)return
   if(s.isSeated&&e.code==='Space'){
     to.copy(origin);end.copy(rotation)
     s.isSeated=false;s.currentSeatId=s.currentTableId=null
   }else if(!s.isSeated&&e.code==='KeyE'){
     const p=nearest()
     if(!p)return
     origin.copy(camera.position);rotation.copy(camera.quaternion)
     to.set(p.x,1.21,p.z+p.seat.offset)
     camera.position.copy(to);camera.lookAt(p.seat.targetX,p.seat.targetY,p.seat.targetZ)
     end.copy(camera.quaternion);camera.position.copy(origin);camera.quaternion.copy(rotation)
     s.isSeated=true;s.currentSeatId=p.name;s.currentTableId=p.seat.tableId
   }else return
   highlight(null);elapsed=0;s.transition=true;from.copy(camera.position);start.copy(camera.quaternion)
   controls.enabled=false
 })
 document.addEventListener('mousedown',e=>{
   if(e.button||!controls.isLocked||s.transition||s.isPhoneVisible||!s.isSeated)return
   target=pick()
   if(!target)return
   ctx=new AudioContext();ctx.resume()
   elapsed=0;s.isScanning=s.isPhoneVisible=true;controls.enabled=false
   returnView.copy(end);start.copy(camera.quaternion);camera.lookAt(target.position)
   aim=camera.quaternion.clone();camera.quaternion.copy(start)
   highlight(null);document.body.classList.add('phone')
 })
 function ping(){
   const tone=ctx.createOscillator(),gain=ctx.createGain()
   tone.frequency.value=880;gain.gain.value=.045
   gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.22)
   tone.connect(gain).connect(ctx.destination);tone.start();tone.stop(ctx.currentTime+.23)
 }
 function message(text){if(hint.textContent!==text)hint.textContent=text}
 return dt=>{
   if(s.transition){
     elapsed+=dt
     const t=Math.min(1,elapsed/.42),u=t*t*(3-2*t)
     camera.position.lerpVectors(from,to,u);camera.quaternion.slerpQuaternions(start,end,u)
     if(t===1){s.transition=false;controls.enabled=true}
     message('');return true
   }
   if(s.isPhoneVisible){
     message('');elapsed+=dt
     if(closing){
       const u=Math.min(1,elapsed/.45)
       device.group.position.y=closeY-.6*u*u
       camera.quaternion.slerpQuaternions(start,returnView,u)
       if(u===1){
         closing=s.isPhoneVisible=false;controls.enabled=true;device.reset()
         document.body.classList.remove('phone')
         if(!controls.isLocked)welcome.hidden=false
       }
     }else if(s.isScanning){
       if(elapsed>=2.3&&elapsed-dt<2.3)ping()
       device.frame(elapsed,target)
       camera.quaternion.slerpQuaternions(start,aim,Math.min(1,elapsed/1.1))
       if(elapsed>2.8)camera.quaternion.slerpQuaternions(aim,returnView,Math.min(1,(elapsed-2.8)/.5))
       if(elapsed>=3.3){
         s.isScanning=false;s.isVoiceSessionActive=true;controls.unlock()
         stop=assistant(close,ctx)
       }
     }
     return true
   }
   const active=s.isSeated&&s.confirmedOrders[s.currentTableId]
   const hit=controls.isLocked&&s.isSeated&&pick()
   highlight(hit)
   message(!controls.isLocked?'':hit?(active?'[ Left Click ] Contact waiter':'[ Left Click ] Scan QR & Order'):s.isSeated?(active?active.status+' · ':'Aim at QR · ')+'Space to stand':nearest()?'E · Sit down to place an order':targets.some(m=>m.position.distanceTo(camera.position)<1.8)?'Sit down to place an order':'')
   return s.isSeated
 }
}
