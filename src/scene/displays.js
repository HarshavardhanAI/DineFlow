import {paint,object,box,panel,wood} from './model.js'
import {menu} from '../../shared/menu.js'

export function createMenu(){
 const board=paint(c=>{
   c.fillStyle='#102d28';c.fillRect(0,0,1024,512)
   c.textAlign='center';c.fillStyle='#ffdea3';c.font='bold 46px Georgia'
   c.fillText('DESI DHABA   ·   MENU',512,53)
   c.fillRect(24,68,976,2);c.fillRect(511,85,2,400)
   for(const [x,groups] of [[28,['MAIN COURSE','RICE']],[538,['INDIAN BREADS','BEVERAGES']]]){
     let y=114
     for(const group of groups){
       c.textAlign='left';c.fillStyle='#ffbf63';c.font='bold 35px Arial'
       c.fillText(group,x,y)
       for(const [name,price] of menu[group]){
         y+=47;c.font='bold 36px Arial';c.fillStyle='#fff9df'
         c.textAlign='left';c.fillText(name,x,y,341)
         c.textAlign='right';c.fillText('₹'+price,x+458,y)
       }
       y+=57
     }
   }
 },1024,512)
 board.userData.lit=true
 object('menu',0,-5.78)
 box(0,2.38,-5.78,5.48,2.49,.13,wood)
 panel(0,2.38,-5.70,5.34,2.38,board)
}
const displays=new Map()
const colors={Accepted:'#93ceff',Rejected:'#ff9179','No orders yet':'#c9d2d7','Order received':'#71ef99',Preparing:'#ffc24d',Ready:'#76ef9e',Served:'#76ef9e'}
export function createOrderScreen(tableId,x){
 const texture=paint(()=>{},768,432)
 texture.userData.lit=true
 object('order_display_'+tableId,x,-5.74).userData.tableId=tableId
 box(x,2.48,-5.82,.6,.4,.16,'#282525')
 box(x,2.48,-5.68,3.68,2.095,.1,'#101014')
 panel(x,2.48,-5.62,3.6,2.025,texture)
 displays.set(tableId,{texture})
 updateOrderScreen(tableId)
}
export function updateOrderScreen(tableId,{items=[],status='No orders yet'}={}){
 const screen=displays.get(tableId)
 const key=JSON.stringify([items,status])
 if(screen.key===key)return false
 const c=screen.texture.image.getContext('2d')
 const bg=c.createLinearGradient(0,0,0,432)
 bg.addColorStop(0,'#193945');bg.addColorStop(1,'#07141e')
 c.fillStyle=bg;c.fillRect(0,0,768,432)
 c.textAlign='center';c.fillStyle='#ffda90';c.font='bold 65px Arial'
 c.fillText('TABLE '+tableId,384,81)
 c.fillRect(48,110,672,3)
 const step=Math.min(54,162/items.length)
 c.fillStyle='#ffffff';c.font='bold '+Math.floor(step*.74)+'px Arial'
 items.forEach(({name,quantity},i)=>{
   const y=112+step*(i+.8)
   c.textAlign='left';c.fillText(name,48,y,553)
   c.textAlign='right';c.fillText('×'+quantity,720,y,100)
 })
 if(items.length){
   const total=items.reduce((sum,i)=>sum+i.quantity*Object.values(menu).flat().find(([name])=>name===i.name)[1],0)
   c.fillStyle='#ffdf98';c.fillRect(48,281,672,2);c.font='bold 45px Arial'
   c.textAlign='left';c.fillText('TOTAL',48,332)
   c.textAlign='right';c.fillText('₹'+total,720,332)
   c.fillStyle=colors[status];c.textAlign='center';c.font='bold 49px Arial'
   c.fillText('●  '+status.toUpperCase(),384,401,680)
 }else{
   c.fillStyle=colors[status];c.textAlign='center';c.font='bold 76px Arial'
   c.fillText(status,384,276,690)
 }
 screen.key=key;screen.texture.needsUpdate=true
 return true
}
