import * as T from 'three'
export const scene=new T.Scene(), solids=[], objects={}
let owner=null
export function object(name,x,z,w,d){
 owner=new T.Group()
 owner.name=name
 owner.userData={id:name,kind:name.split('_')[0],x,z}
 objects[name]=owner
 scene.add(owner)
 if(w) solids.push([x-w/2,x+w/2,z-d/2,z+d/2])
 return owner
}
export function paint(fn,w=512,h=512){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 return t
}
export function sign(bg,fg,lines,w=768,h=256){
 return paint((c,w,h)=>{
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(10,10,w-20,h-20)
 c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
 const step=(h-36)/lines.length
 c.font='bold '+Math.floor(step*.74)+'px "Nirmala UI",Arial'
 lines.forEach((s,i)=>c.fillText(s,w/2,18+(i+.51)*step,w-54))
 },w,h)
}
function grain(base,wood=false){
 return paint(c=>{
 c.fillStyle=base;c.fillRect(0,0,512,512)
 for(let i=0;i<32000;i++){
 c.fillStyle=i%2?'#fff3bf22':'#31180622'
 c.fillRect(Math.random()*512,Math.random()*512,wood?Math.random()*100:4,wood?1:3)
 }
 })
}
export const wood=grain('#94502b',true), cement=grain('#beaa92'),steel='#bbc7c9',dark='#442519'
const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry(1,1,1,16),pot:new T.SphereGeometry(1,12,8),leaf:new T.IcosahedronGeometry(1,0),cone:new T.CylinderGeometry(.65,1,1,12),panel:new T.PlaneGeometry()}
shapes.flag=new T.BufferGeometry();shapes.flag.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,0,-1,0,.5,0,0],3));shapes.flag.computeVertexNormals()
export function flag(x,y,z,m){part('flag',x,y,z,.275,.36,1,m)}
const batches=new Map(), materials=new Map(), matrix=new T.Object3D()
function part(shape,x,y,z,w,h,d,m,rx=0,ry=0,rz=0){
 const key=m.isTexture?m:m===steel?'metal':m[0]==='!'?'lit':'base'
 if(!materials.has(key)) materials.set(key,m.userData?.lit?new T.MeshBasicMaterial({map:m,fog:false}):key==='metal'?new T.MeshPhongMaterial({specular:0xffffff,shininess:14}):key==='lit'?new T.MeshBasicMaterial():new T.MeshLambertMaterial({map:m.isTexture?m:null,side:T.DoubleSide}))
 const id=shape+materials.get(key).id
 if(!batches.has(id))batches.set(id,{shape,mat:materials.get(key),items:[]})
 matrix.position.set(x,y,z);matrix.rotation.set(rx,ry,rz);matrix.scale.set(w,h,d);matrix.updateMatrix()
 batches.get(id).items.push([matrix.matrix.clone(),m.isTexture?'white':m.replace('!',''),owner])
}
export function finish(){
 for(const {shape,mat,items} of batches.values()){
 const mesh=new T.InstancedMesh(shapes[shape],mat,items.length)
 mesh.userData.ids=[]
 items.forEach(([matrix,color,group],i)=>{
 mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))
 mesh.userData.ids.push(group.name)
 })
 scene.add(mesh)
 }
 batches.clear()
}
export const box=part.bind(null,'box'),cyl=part.bind(null,'round'),ball=part.bind(null,'pot'),cone=part.bind(null,'cone'),leaf=part.bind(null,'leaf')
export function panel(x,y,z,w,h,m,angle=0){part('panel',x,y,z,w,h,1,m,angle)}
const shade=paint(c=>{
 const g=c.createRadialGradient(64,64,1,64,64,64)
 g.addColorStop(0,'#351805ad');g.addColorStop(.65,'#35180555');g.addColorStop(1,'#35180500')
 c.fillStyle=g;c.fillRect(0,0,128,128)
},128,128)
export function shadow(x,z,w,d){panel(x,.009,z,w,d,shade,-Math.PI/2)}
export function transparent(){materials.get(shade).transparent=true;materials.get(shade).depthWrite=false}


