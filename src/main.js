import {syncKitchen} from './sync.js'
import * as T from 'three'
import './style.css'
import {scene,finish,transparent,paint} from './model.js'
import {createDhabaStructure,surroundings} from './dhaba.js'
import {seating} from './furniture.js'
import {kitchen} from './kitchen.js'
import {player} from './player.js'
const renderer=new T.WebGLRenderer({antialias:false})
document.body.append(renderer.domElement)
const camera=new T.PerspectiveCamera(75,1,.045,105)
const low=document.querySelector('input'),stats=document.querySelector('pre')
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(low.checked?.7:1);renderer.setSize(innerWidth,innerHeight)
}
low.onchange=resize;addEventListener('resize',resize);resize()
scene.fog=new T.FogExp2('#ffcd90',.028)
scene.background=paint(c=>{
 const g=c.createLinearGradient(0,0,0,512)
 g.addColorStop(0,'#699fb1');g.addColorStop(.43,'#ffda97');g.addColorStop(1,'#ed9660')
 c.fillStyle=g;c.fillRect(0,0,8,512)
},8,512)
scene.add(new T.HemisphereLight(0xfff3df,0xffc39a,1.88))
const sun=new T.DirectionalLight(0xffda9d,2.08)
sun.position.set(-7,6,5);scene.add(sun)
createDhabaStructure();surroundings();kitchen()
seating({cot:[-3.2,2.55],low:[-3.2,1.12],dining:[3.1,1.12]})
transparent();finish();syncKitchen()
scene.add(camera);const move=player(camera,renderer.domElement)
addEventListener('keydown',e=>{if(e.code==='F3'){e.preventDefault();if(!e.repeat)stats.hidden=!stats.hidden}})
let last=performance.now(),start=last,count=0
function tick(now){
 move(Math.min(.06,(now-last)/1000));last=now
 renderer.render(scene,camera);count++
 if(now-start>=1000){
 const {render,memory}=renderer.info
 if(!stats.hidden)stats.textContent=Math.round(count*1000/(now-start))+' FPS | '+render.triangles+' triangles | '+render.calls+' calls | '+memory.geometries+' geometries | '+memory.textures+' textures'
 count=0;start=now
 }
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

