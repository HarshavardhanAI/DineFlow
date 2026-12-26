import {object,box,cyl,ball,cone,leaf,panel,shadow,paint,sign,wood,dark,steel,cement} from './model.js'

import QRCode from 'qrcode'
import * as THREE from 'three'
import {scene} from './model.js'
export const targets=[]
const codes=new Map()
function createQRStand(id,x,y,z,eyeDistance){
 const tableId=id.slice(0,2)
 object('qr_'+id,x,z).userData.tableId=tableId
 if(!codes.has(tableId)){
   const code=QRCode.create('dineflow:table_'+tableId)
   const n=code.modules.size
   codes.set(tableId,paint(c=>{
     c.fillStyle='white';c.fillRect(0,0,512,512);c.fillStyle='#111'
     for(let r=0;r<n;r++)for(let col=0;col<n;col++)
       if(code.modules.get(r,col))c.fillRect((col+4)*16,(r+4)*16,16,16)
   },(n+8)*16,(n+8)*16))
 }
 const tilt=-Math.atan2(1.21-y-.15,eyeDistance)
 box(x,y+.019,z,.24,.038,.19,dark)
 box(x,y+.15,z,.22,.25,.022,dark,tilt)
 const face=new THREE.Mesh(new THREE.PlaneGeometry(.204,.204),new THREE.MeshBasicMaterial({map:codes.get(tableId)}))
 face.position.set(x,y+.15-.013*Math.sin(tilt),z+.013*Math.cos(tilt))
 face.rotation.x=tilt;face.userData.tableId=tableId
 const rim=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(.215,.215)),new THREE.LineBasicMaterial({color:0xffbf47}))
 rim.visible=false;face.add(rim);targets.push(face);scene.add(face)
}
function legs(x,z,w,d,h,r=.08){
 for(const a of [-1,1])for(const b of [-1,1]){
 const X=x+a*(w/2-.07),Z=z+b*(d/2-.07)
 box(X,h/2,Z,r,h,r,dark);shadow(X,Z,.36,.36)
 }
 shadow(x,z,w*1.7,d*1.7)
}
export function createCharpai(x,z){
 object('charpai_01',x,z,2.2,1).userData.seat={label:'cot',halfWidth:1.1,halfDepth:.5,tableId:'01',offset:-.2,targetX:x,targetY:1.06,targetZ:z-1.2}
 legs(x,z,2.2,1,.52,.12)
 for(const a of [-1,1]){
 box(x,.44,z+a*.45,2.13,.11,.09,wood)
 box(x+a*1.03,.44,z,.1,.11,.94,wood)
 for(const b of [-1,1])ball(x+a*1.03,.54,z+b*.43,.075,.07,.075,wood)
 }
 const rope=paint(c=>{
 for(let i=0;i<128;i++)for(let j=0;j<64;j++){
 const stripe=Math.abs((i+j)%32-16)+Math.abs((i-j+64)%32-16)
 c.fillStyle=(i+j)%2?stripe<14?'#ae3922':'#f1c573':stripe>19?'#166260':'#dab075'
 c.fillRect(i*8,j*8,7,7)
 }
 },1024,512)
 box(x,.462,z,2,.04,.85,dark);panel(x,.485,z,2,.84,rope,-Math.PI/2)
}
export function createDiningTable(id,x,z,h,w,d){
 object('table_'+id,x,z,w,d);legs(x,z,w,d,h-.072)
 box(x,h-.1,z,w-.1,.12,d-.1,dark)
 for(let i=0;i<5;i++)box(x,h-.035,z+d*(i-2)/5,w,.07,d/5-.005,wood)
 for(const a of [-1,1]){
 cyl(x+a*(w/2-.13),h+.063,z+.17,.042,.125,.042,steel)
 cyl(x+a*(w/2-.13),h+.127,z+.17,.036,.002,.036,'#515053')
 }
 const center=x
 if(id==="01")x+=.38
 cyl(x,h+.13,z-.07,.095,.26,.095,steel)
 ball(x,h+.265,z-.07,.1,.026,.1,steel)
 for(const a of [-1,1])box(x+.12,h+.14+a*.07,z-.07,.075,.018,.02,steel)
 box(x+.15,h+.14,z-.07,.018,.15,.02,steel)
 if(id==='01')createQRStand(id,center,h,z+.08,1.15)
 else for(const a of [-1,1])createQRStand(a<0?'02':'02_right',center+a*.46,h,z+.05,.95)
}
export function createChair(id,x,z){
 object('seat_'+id,x,z,.54,.54).userData.seat={label:'chair',halfWidth:.27,halfDepth:.27,tableId:'02',offset:0,targetX:x,targetY:1.18,targetZ:z-1}
 legs(x,z,.54,.54,.42,.055)
 box(x,.45,z,.54,.06,.54,wood)
 for(const b of [-1,1])box(x+b*.21,.71,z+.235,.055,.57,.055,dark)
 for(let i=0;i<3;i++)box(x,.68+i*.13,z+.235,.48,.095,.05,wood)
}
export function seating({cot,low,dining}){
 createCharpai(...cot);createDiningTable('01',...low,.39,1.4,.73)
 createDiningTable('02',...dining,.78,1.84,.9)
 for(const a of [-1,1])createChair(a<0?'01':'02',dining[0]+a*.46,dining[1]+1)
}

