import {state} from '../orders.js'
import {seatingControls} from './seating.js'
import {Vector3} from 'three'
import {PointerLockControls} from 'three/addons/controls/PointerLockControls.js'
import {solids} from '../scene/model.js'
export function player(camera,canvas){
 camera.position.set(0,1.65,10.85)
 camera.lookAt(0,1.78,0)
 const controls=new PointerLockControls(camera,canvas)
 controls.minPolarAngle=.16;controls.maxPolarAngle=Math.PI-.16
 controls.pointerSpeed=.8
 const keys=new Set(),forward=new Vector3(),button=document.querySelector('button'),welcome=document.querySelector('#welcome')
 button.onclick=()=>controls.lock()
 controls.addEventListener('lock',()=>welcome.hidden=true)
 controls.addEventListener('unlock',()=>{keys.clear();button.textContent='Resume';welcome.hidden=state.isPhoneVisible})
 addEventListener('keydown',e=>keys.add(e.code))
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{keys.clear();if(controls.isLocked)controls.unlock()})
 function free(x,z){
 if(Math.abs(x)>8.6||z>11.9||z< -5.55)return false
 for(let i=0;i<solids.length;i++){
 const b=solids[i]
 const dx=Math.max(0,b[0]-x,x-b[1]),dz=Math.max(0,b[2]-z,z-b[3])
 if(dx*dx+dz*dz<.09)return false
 }
 return true
 }
 const updateSeat=seatingControls(camera,controls)
 return dt=>{
 if(updateSeat(dt))return
 const a=keys.has('KeyW')-keys.has('KeyS'),b=keys.has('KeyD')-keys.has('KeyA')
 if(!controls.isLocked||(!a&&!b))return
 camera.getWorldDirection(forward).setY(0).normalize()
 const scale=3*dt/Math.hypot(a,b),p=camera.position
 const x=p.x+(a*forward.x-b*forward.z)*scale,z=p.z+(a*forward.z+b*forward.x)*scale
 if(free(x,p.z))p.x=x
 if(free(p.x,z))p.z=z
 }
}

