import { armoredPeriods, createArmored } from './armored';
import { actionPeriods } from './behaviour';
import { createCarnotaurus } from './carnotaurus';
import { createGallimimus } from './gallimimus';
import { createHunter } from './hunters';
import { createLeaps } from './leaps';
import { createPerch } from './perch';
import { createPlumage, plumagePeriods } from './plumage';
import { createPounce } from './pounce';
import { createPteranodon } from './pteranodon';
import { createStride } from './stride';
import { createWater } from './water';

export type Paint = (phase:number)=>void;
type Setup = (canvas:HTMLCanvasElement, source:HTMLImageElement, width:number)=>Paint;
type Idle = { period:number; create:Setup };

// Bind the species to its own skeleton and action once, outside the frame loop.
function group<T extends string>(periods:Record<T,number>, create:(...args:[...Parameters<Setup>, T])=>Paint) {
  const rigs:Record<string,Idle> = {};
  for(const species of Object.keys(periods) as T[]){
    rigs[species]={ period:periods[species], create:(canvas,image,width)=>create(canvas,image,width,species) };
  }
  return rigs;
}

export const idleRigs:Record<string,Idle> = {
  gallimimus: { period:7.6, create:createGallimimus },
  omniraptor: { period:5.7, create:createPounce },
  pteranodon: { period:6.8, create:createPteranodon },
  herrerasaurus: { period:8.6, create:createPerch },
  tyrannosaurus: { period:8, create:createStride },
  carnotaurus: { period:8.4, create:createCarnotaurus },
  ...group({ dryosaurus:4.3, pachycephalosaurus:6.4, tenontosaurus:7.4 },createLeaps),
  ...group({ deinosuchus:7.8, austroraptor:6.7, beipiosaurus:5.4 },createWater),
  ...group(armoredPeriods,createArmored),
  ...group(plumagePeriods,createPlumage),
  ...group(actionPeriods,createHunter),
};
