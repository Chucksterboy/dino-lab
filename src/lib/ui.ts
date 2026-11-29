import type { Species } from '../data';
import { dataset, formatNumber } from '../data';

export const snapshotDate = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}).format(new Date(dataset.importedAt));
export const artFor=(s:Species)=>`/art/${s.id==='beipiosaurus'?'beipiaosaurus':s.id}.webp`;
export const dietOf=(s:Species)=>s.kind==='wildlife'?'Wildlife':s.diet??'Diet unavailable';
export const accentOf=(s:Species)=>s.diet==='Carnivore'?'#f0b180':s.diet==='Herbivore'?'#b9ec79':s.diet==='Omnivore'?'#79ded0':'#b8c5d5';
export const num=(n:number|null|undefined,digits=1)=>formatNumber(n,digits);
export function comparisonDifference(value:number|null,reference:number|null):string|null{
 if(value===null||reference===null||reference===0)return value===0&&reference===0?'0%':null;
 // A refill duration and a drain duration describe different events.
 if((value<0)!==(reference<0))return null;
 const difference=(value/reference-1)*100;
 return `${difference>0?'+':''}${num(difference,1)}%`;
}
