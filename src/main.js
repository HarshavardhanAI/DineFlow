import {environment,animate} from './scene/render.js'
import {syncKitchen} from './diner/sync.js'
import './style.css'
import {scene,finish,transparent} from './scene/model.js'
import {createDhabaStructure,surroundings} from './scene/dhaba.js'
import {seating} from './scene/furniture.js'
import {kitchen} from './scene/kitchen.js'
import {player} from './diner/player.js'
const {camera,renderer,stats}=environment()
createDhabaStructure();surroundings();kitchen()
seating({cot:[-3.2,2.55],low:[-3.2,1.12],dining:[3.1,1.12]})
transparent();finish();syncKitchen()
scene.add(camera);const move=player(camera,renderer.domElement)
animate(renderer,camera,stats,move)
