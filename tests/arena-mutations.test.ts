import test from 'node:test';
import assert from 'node:assert/strict';
import { canEquip, combatEstimate, initialConditions, mutationValue } from '../src/lib/nativeCombat.ts';
import type { ArenaActor } from '../src/lib/nativeCombat.ts';

const actor=(weight:number|null,diet='Carnivore'):ArenaActor=>({conditions:initialConditions(),diet,weight});
const close=(a:number|null,b:number)=>assert.ok(a!=null&&Math.abs(a-b)<1e-8,String(a)+' ≠ '+b);

test('combat mutation tiers use native diet gates and named life values', () => {
 assert.equal(mutationValue('Hemomania',2),.07);
 assert.equal(canEquip('Hemomania','Omnivore'),false);
 assert.equal(canEquip('Hemomania','Scavenger'),true);
 assert.equal(canEquip('Congenital Hypoalgesia','Herbivore'),true);
 assert.equal(canEquip('Congenital Hypoalgesia','Wildlife'),false);
});

test('Prey Drive applies on the boundary and switches at the correct hit during a matchup', () => {
 const attack=actor(100), target=actor(100);
 attack.conditions.tiers['Accelerated Prey Drive']=3;
 const high=combatEstimate(10,attack,target,100,36);
 assert.equal(high.first,10);
 assert.equal(high.events,4);
 const low=combatEstimate(10,attack,target,100,35);
 assert.equal(low.first,12); assert.equal(low.events,3);
 const fromFull=combatEstimate(1,attack,target,100,100);
 assert.equal(fromFull.events,65+30);
});

test('Hemomania, hunger and weight defense scale their proper actor by the native formulas', () => {
 const attack=actor(200), target=actor(180,'Omnivore');
 attack.conditions.tiers.Hemomania=3;
 attack.conditions.tiers['Hypermetabolic Inanition']=3;
 attack.conditions.hunger=20;
 target.conditions.tiers['Congenital Hypoalgesia']=2;
 target.conditions.bleeding=true;
 close(combatEstimate(100,attack,target,100,100).first,100*1.1*1.2*.95);
 target.weight=20;
 close(combatEstimate(100,attack,target,100,100).first,100*1.1*1.2*.8);
 target.weight=201;
 close(combatEstimate(100,attack,target,100,100).first,100*1.1*1.2);
 target.conditions.bleeding=false;
 close(combatEstimate(100,attack,target,100,100).first,120);
 target.weight=null;
 assert.equal(combatEstimate(100,attack,target,100,100).first,null);
});
