import {flag,object,box,cyl,ball,cone,leaf,panel,shadow,paint,sign,wood,dark,steel,cement} from './model.js'

export function createDhabaStructure(){
 object('back_wall',0,-6,14,.22)
 const clay=paint(c=>{
   c.fillStyle='#b85c38';c.fillRect(0,0,512,512)
   for(let i=0;i<45000;i++){
     c.fillStyle=i%2?'#d98b6555':'#792b1b24'
     c.fillRect(Math.random()*512,Math.random()*512,2+i%6,3)
   }
 })
 box(0,1.95,-6,14,3.9,.22,clay)
 box(0,.32,-5.88,14,.64,.03,'#873920')
 for(const a of [-1,1]){
   const x=a*7
   object('side_wall_'+a,x,-.07,.2,11.86)
   box(x,.6,-.07,.2,1.2,11.86,clay)
   box(x,3.47,-.07,.2,.84,11.86,clay)
   box(x,2.12,-3.94,.2,1.86,3.92,clay)
   box(x,2.12,5.5,.2,1.86,.72,clay)
   box(x,1.22,-.07,.33,.09,11.86,wood)
   box(x,3.02,-.07,.31,.13,11.86,wood)
   box(x,.26,-.07,.23,.52,11.86,'#84381f')
   for(const y of [.66,1.06])box(a*6.89,y,0,.03,.025,11.7,'#f5deb3')
   for(let i=-11;i<=11;i++){
     box(a*6.89,.86,i*.5,.03,.2,.2,'#f5deb3',.785)
     box(a*6.87,.86,i*.5,.02,.11,.11,'#a64b2a',.785)
     ball(a*6.875,.86,i*.5+.25,.02,.039,.039,'#f5deb3')
   }
 }
 for(let i=-3;i<=3;i++)for(let j=-2;j<=3;j++)box(i*2,-.06,j*2-1,1.994,.12,1.994,cement)
 for(let i=-48;i<=48;i++)box(i*.151,3.96,0,.211,.04,12.7,i%2?'#576967':'#79827b',0,0,i%2?.73:-.73)
 for(const z of [-5.6,-2,1.9,5.75]){
 box(0,3.69,z,14.6,.26,.19,dark)
 for(const x of [-6.75,6.75,...(z===5.75?[-3.65,3.65]:[])]){
 object('pillar_'+x+'_'+z,x,z,.34,.34)
 box(x,1.87,z,.21,3.74,.21,wood)
 box(x,.38,z,.33,.76,.33,'#a03321')
 for(const y of [.76,.88,3.33])box(x,y,z,.26,.065,.26,'#ffc355')
 if(z>-5)for(const a of [-1,1])box(x+a*.42,3.24,z,.13,1.23,.15,dark,0,0,-a*.8)
 shadow(x,z,1,1)
 }
 for(const x of (z<-5?[]:z<0?[-6.3,6.3]:[-5,-2,0,2,5])){
 cyl(x,3.35,z,.014,.57,.014,dark)
 cone(x,3.07,z,.16,.12,.16,'#80381a')
 ball(x,2.96,z,.093,.13,.093,'!#fff3a4')
 }
 }
 object('entrance',0,6)
 box(0,3.97,6.4,5.4,1.44,.16,dark)
 panel(0,3.97,6.49,5.26,1.32,sign('#a32114','#ffde80',['✦ देसी ढाबा ✦'],1024,256))
 for(const z of [6.15])for(let i=0;i<44;i++){
 const x=(i-21.5)*.31,y=3.53-.56*Math.abs(Math.sin(i*Math.PI/14.33))
 box(x,y,z,.34,.022,.024,dark,0,0,-.34*Math.cos(i*Math.PI/14.33)*Math.sign(Math.sin(i*Math.PI/14.33)))
 flag(x,y,z,['#f45026','#ffbe16','#168e83','#c52948'][i%4])
 }
}
function plant(x,z){
 object('plant_'+x,x,z,.65,.65)
 cone(x,.29,z,.34,.57,.34,'#ad4827',Math.PI)
 cyl(x,.56,z,.37,.09,.37,'#e07640')
 for(let i=0;i<12;i++)leaf(x+.27*Math.sin(i),.95,z+.27*Math.cos(i),.15,.48,.13,i%2?'#487239':'#83a241',0,i,-.56)
 shadow(x,z,1.6,1.6)
}
export function surroundings(){
 object('road',0,16)
 box(0,-.16,0,160,.24,160,'#d29a60')
 box(0,-.053,16,150,.06,7,'#555052')
 for(let i=-15;i<=15;i++)box(i*4,-.018,16,2,.01,.13,'#f8e3bc')
 for(const z of [12.8,19.2])box(0,-.018,z,150,.01,.1,'#fff2cf')
 for(let i=0;i<96;i++){
 const x=Math.sin(i*4)* (22+i%25),z=Math.cos(i*4)*(24+i%26)
 leaf(x,1,z,5,2+i%5,4,i%2?'#878542':'#556939')
 }
 for(const x of [-14,-10,10,14])for(const z of [-10,1,9,23]){
 cyl(x,2,z,.24,4,.24,dark)
 for(let i=0;i<7;i++)leaf(x+Math.sin(i)*1.5,4+i%3,z+Math.cos(i)*1.4,2,1.8,2,['#657737','#879336','#404f27'][i%3])
 shadow(x,z,7,6)
 }
 plant(-5,6.3);plant(-2.85,6.2);plant(5.7,6.25)
 object('matka',2.78,6.27,.85,.85)
 cyl(2.78,.25,6.27,.34,.5,.34,wood)
 ball(2.78,.87,6.27,.43,.47,.43,'#c9572d')
 cyl(2.78,.91,6.27,.431,.055,.431,'#ffcf82')
 cyl(2.78,1.31,6.27,.23,.12,.23,'#9d3920')
 cyl(2.78,1.39,6.27,.25,.05,.25,steel)
 shadow(2.78,6.27,1.6,1.6)
}

