import {createMenu,createOrderScreen} from './displays.js'
import {object,box,cyl,ball,cone,leaf,panel,shadow,paint,sign,wood,dark,steel,cement} from './model.js'

function createTandoor(x,z){
 object('tandoor',x,z,1.2,1.2)
 ball(x,.59,z,.63,.7,.63,'#bc542f')
 cyl(x,1.2,z,.41,.14,.41,'#e08751')
 cyl(x,1.275,z,.33,.02,.33,dark)
 cyl(x,1.29,z,.22,.01,.22,'!#fe7025')
}
export function createKitchenCounter(){
 object('kitchen_counter',0,-2.6,10,.8)
 box(0,.5,-2.6,9.9,1,.73,'#a6391d')
 for(let i=-9;i<=9;i++){
 box(i*.51,.51,-2.22,.29,.29,.04,'#ffbd53',0,0,.785)
 box(i*.51,.51,-2.19,.18,.18,.03,'#176264',0,0,.785)
 }
 for(const y of [.12,.9])box(0,y,-2.21,9.9,.045,.05,'#ffd579')
 box(0,1,-2.6,10,.11,.8,dark);shadow(0,-2.3,14,1.6)
 createMenu()
 for(const a of [-1,1]){
   createOrderScreen(a<0?'01':'02',a*4.7)

 }
 object('menu_base',0,-5.41,5.48,.9)
 box(0,.54,-5.41,5.48,1.08,.9,'#a64b2a')
}
export function kitchen(){
 createKitchenCounter();createTandoor(-4,-4.65)
 object('stove',4.58,-4.68,3.48,1)
 box(4.58,.48,-4.68,3.48,.96,1,'#303433')
 box(4.58,.96,-4.68,3.48,.08,1,steel)
 for(const x of [3.47,4.58,5.69]){
 cyl(x,1.06,-5,.38,.11,.38,dark)
 ball(x,1.33,-5,.38,.31,.38,steel)
 cyl(x,1.54,-5,.34,.065,.34,steel)
 ball(x,1.61,-5,.07,.05,.07,dark)
 for(const a of [-1,1])box(x+a*.39,1.44,-5,.16,.045,.08,dark)
 }
 box(0,1.09,-5.41,5.48,.045,.92,steel)
 for(const a of [-1,1]){
   box(a*4.7,1.17,-5.66,3.6,.08,.4,wood)
   for(let i=0;i<10;i++){
     const x=a*(3.15+i*.34)
     cyl(x,1.305,-5.66,.1,.19,.1,['#b63117','#eb9823','#748333',steel][i%4])
     cyl(x,1.415,-5.66,.11,.03,.11,dark)
   }
 }
 for(let i=0;i<5;i++){
   const x=-5.96+i*.28
   cyl(x,.94,-5.42,.016,.45,.016,steel);ball(x,.71,-5.42,.085,.12,.04,steel)
 }
 for(const x of [-3,3])for(let i=0;i<6;i++)cyl(x,1.08+i*.036,-2.55,.19,.033,.19,steel)
}
