import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {paint} from '../scene/model.js'

export function phone(camera){
 const group=new T.Group()
 group.visible=false;camera.add(group)
 const texture=paint(()=>{},320,640)
 const c=texture.image.getContext('2d')
 function add(geometry,material,z){
   const m=new T.Mesh(geometry,material)
   m.position.z=z;group.add(m);return m
 }
 add(new RoundedBoxGeometry(.152,.30,.017,3,.008),new T.MeshPhongMaterial({color:0x17191d,specular:0x888888}),0)
 add(new T.PlaneGeometry(.14,.28),new T.MeshBasicMaterial({map:texture}),.009)
 add(new T.CircleGeometry(.0045,16),new T.MeshBasicMaterial({color:0x07080a}),.010).position.y=.129
 const line=add(new T.PlaneGeometry(.103,.002),new T.MeshBasicMaterial({color:0x29ff89}),.011)
 let last=''
 function draw(stage,target){
   if(last===stage)return
   last=stage
   const ok=stage==='success'
   const g=c.createLinearGradient(0,0,320,640)
   g.addColorStop(0,'#394147');g.addColorStop(1,'#17100e')
   c.fillStyle=g;c.fillRect(0,0,320,640)
   c.textAlign='center';c.fillStyle='#ffcf88';c.font='bold 24px Arial'
   c.fillText('DESI DHABA',160,91)
   if(stage!=='voice'){
     c.drawImage(target.material.map.image,56,216,208,208)
     c.strokeStyle=ok?'#55fca4':'white';c.lineWidth=6
     for(const a of [-1,1])for(const b of [-1,1]){
       const x=160+a*122,y=320+b*122
       c.beginPath();c.moveTo(x-32*a,y);c.lineTo(x,y);c.lineTo(x,y-32*b);c.stroke()
     }
   }else{
     c.fillStyle='#ed933a';c.beginPath();c.arc(160,305,68,0,7);c.fill()
     c.fillStyle='#fff';c.fillText('Voice waiter',160,315)
   }
   c.fillStyle=ok?'#55fca4':'white'
   c.fillText(ok?'✓ QR Scanned Successfully':stage==='voice'?'Your table':stage==='scan'?'Scanning QR code...':'Align QR code',160,511,296)
   if(ok||stage==='voice')c.fillText('Table '+target.userData.tableId,160,566)
   texture.needsUpdate=true
 }
 const ease=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t)}
 return {group,frame(t,target){
   group.visible=true
   const lift=1-Math.pow(1-Math.min(1,t/.6),3),aim=ease((t-.6)/.5),lower=ease((t-2.8)/.5)
   group.position.set(.19-.19*aim+.145*lower,-.52+.47*lift+.05*aim-.163*lower,-.297)
   group.rotation.set(-.22*(1-aim),-.31*(1-aim+lower),-.25*(1-lift)-.08*lower)
   line.visible=t>=1.1&&t<2.3;line.position.y=.052*Math.cos((t-1.1)*5.236)
   draw(t<1.1?'aim':t<2.3?'scan':t<2.8?'success':'voice',target)
 },reset(){last='';group.visible=false}}
}
