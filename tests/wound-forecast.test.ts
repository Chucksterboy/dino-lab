import test from 'node:test';
import assert from 'node:assert/strict';
import { getSpecies, playableSpecies } from '../src/data/index.ts';
import { speciesAttacks } from '../src/lib/species-attacks.ts';
import { arenaSample, initialConditions } from '../src/lib/nativeCombat.ts';
import { healthAfterBleeding } from '../src/lib/bleeding.ts';
import { defaultPlan, woundForecast, woundSeconds } from '../src/lib/wound-forecast.ts';

function adult(id:string) {
  const specimen = getSpecies(id)!;
  const sample = arenaSample(specimen,100,'Prime')!;
  const actor = {weight:sample.values.weight!,diet:specimen.diet!,conditions:initialConditions()};
  return {sample,specimen,actor};
}
function attacks(id:string, victim='tyrannosaurus') {
  const {specimen,sample} = adult(id);
  return speciesAttacks(specimen,100,sample.values.bite!,'Prime',adult(victim),sample);
}
type Input = Parameters<typeof woundForecast>[0];
function scenario():Input {
  const rex = adult('tyrannosaurus');
  return {move:attacks('stegosaurus').find(m=>m.name==='Power swing')!,
    maxHp:rex.sample.values.hp!,healthPercent:100,attacker:adult('stegosaurus').actor,
    target:rex.actor,movement:'Trotting',plan:defaultPlan};
}
function close(actual:number|null,expected:number) {
  assert.ok(actual!=null && Math.abs(actual-expected)<1e-7, String(actual)+' should equal '+expected);
}

test('all 24 playables and their 135 attacks distinguish wounds, zero chance and unverified specials',()=>{
  const unresolved = new Set<string>();
  let count=0, zero=0, eligible=0;
  assert.equal(playableSpecies.length,24);
  for (const species of playableSpecies) {
    const attacker = adult(species.id).actor;
    const options = attacks(species.id);
    assert.ok(options.length);
    for (const move of options) {
      count++;
      // A neutral target large enough to survive, small enough to clear the normal 1% threshold.
      const maxHp=move.damage*10;
      const victim={...adult('tyrannosaurus').actor,weight:maxHp};
      const result=woundForecast({move,attacker,target:victim,maxHp,healthPercent:100,movement:'Trotting',plan:defaultPlan})!;
      assert.ok(result,move.id);
      close(result.direct,move.damage);
      close(result.hpLeft+result.total,maxHp);
      if (!move.bleed) {
        unresolved.add(move.id);
        assert.equal(result.bleed,null);
        assert.equal(result.hitsWithBleed,null);
      } else if (move.bleed.chance===0) {
        zero++;
        assert.equal(result.bleed,0,move.id);
        assert.equal(result.reason,'none');
      } else {
        eligible++;
        assert.ok(result.bleed!>0,move.id);
        assert.equal(result.reason,'wound');
      }
    }
  }
  assert.deepEqual([count,eligible,zero],[135,84,45]);
  assert.deepEqual([...unresolved].sort(),['allosaurus-damage-pounce-latchdismount','hallucination-clone',
    'venom-pounce-0','venom-pounce-1','venom-pounce-2','venom-pounce-3']);
});

test('every playable matchup caps damage at available HP and counts each wound only once',()=>{
  for (const source of playableSpecies) {
    const attacker=adult(source.id).actor;
    for (const opponent of playableSpecies) {
      const {actor:target,sample}=adult(opponent.id);
      const maxHp=sample.values.hp!;
      for (const move of attacks(source.id,opponent.id)) {
        const r=woundForecast({move,attacker,target,maxHp,healthPercent:100,movement:'Trotting',plan:{count:3,interval:3}})!;
        assert.ok(r,source.id+' on '+opponent.id+' with '+move.name);
        assert.ok(r.hpLeft>=0 && r.hits<=3 && r.hits>0);
        close(r.hpLeft+r.direct+(r.bleed??0),maxHp);
        assert.ok((r.bleed??0)<=.33*maxHp+1e-7);
        assert.ok(r.bloodLost>=0 && r.bloodLost<=100+1e-7);
        if (move.bleed && move.bleed.chance!==0 && move.damage<maxHp && (move.bleed.directWound || move.damage>=.01*maxHp)) {
          assert.ok(r.bleed!>0,move.id);
          assert.ok(r.hitsWithBleed!>0,move.id+' against '+opponent.id);
        }
        close(r.timeline.at(-1)!.hp,r.hpLeft);
        for(let i=1;i<r.timeline.length;i++) {
          assert.ok(r.timeline[i-1].time<r.timeline[i].time);
          assert.ok(r.timeline[i-1].hp>=r.timeline[i].hp);
        }
      }
    }
  }
});

test('Stego power swings stack separately, applying damage between hits and after the last one',()=>{
  const input=scenario();
  const first=woundForecast(input)!;
  assert.equal(input.move!.bleed!.nativeDefault,true);
  assert.equal(first.direct,1092.5);
  assert.equal(first.elapsed,77);
  close(first.bleed,1092.5/100*77*.33);
  const three=woundForecast({...input,plan:{count:3,interval:3}})!;
  assert.equal(three.direct,3277.5);
  close(three.bleed,1092.5/100*(77+79+82)*.33);
  close(three.hpLeft,8138.4505);
  assert.equal(three.elapsed,88);
  assert.equal(three.hitsWithBleed,9);
  assert.deepEqual(three.timeline.map(p=>p.time),[0,3,6,10,30,60,88]);
  close(three.timeline[2].bleed,1092.5/100*(3+6)*.33);
  for(const count of [8,9,10]) {
    const r=woundForecast({...input,plan:{count,interval:3}})!;
    assert.equal(r.hpLeft===0,count>=9);
    assert.equal(r.hitsWithBleed,9);
  }
  const running=attacks('stegosaurus').find(m=>m.name==='Running power swing')!;
  const run=woundForecast({...input,move:running,plan:{count:3,interval:3}})!;
  assert.equal(run.direct,6210);
  assert.ok(run.bleed!>three.bleed!);
  assert.equal(run.hits,3);
  assert.equal(woundForecast({...input,move:running,movement:'Resting',plan:{count:3,interval:3}})!.hits,3);
});

test('movement, health, reserves and resistance are applied to the recipient',()=>{
  const input=scenario();
  const normal=woundForecast(input)!;
  for(const [movement,multiplier] of [['Resting',.25],['Standing',.5],['Walking',.75],['Trotting',1],['Sprinting',1.5]] as const) {
    close(woundForecast({...input,movement})!.bleed,normal.bleed!*multiplier);
  }
  assert.equal(woundSeconds(100,input.target.conditions),75);
  assert.equal(woundSeconds(0,{stamina:0,hunger:0,water:0}),200);
  input.target.conditions.stamina=50;
  assert.equal(woundForecast(input)!.elapsed,102);
  input.target.conditions.stamina=100;
  input.target.conditions.tiers['Epidermal Fibrosis']=3;
  close(woundForecast(input)!.bleed,normal.bleed!*.75);
  input.target.conditions.tiers['Epidermal Fibrosis']=0;
  const low=woundForecast({...input,healthPercent:40})!;
  assert.ok(low.bleed!>low.elapsed*1092.5*.0033*1.125);
  close(low.direct,normal.direct);
});

test('health and blood have separate caps, and pre-combat loss is charged once',()=>{
  const input=scenario();
  input.maxHp=10000;
  const full=woundForecast(input)!;
  close(full.bleed,1092.5/100*full.elapsed*.33*10000/12274);
  for (const loss of [99,100]) {
    input.target.conditions.bloodLostPercent=loss;
    input.healthPercent=healthAfterBleeding(10000,100,loss).percent;
    const r=woundForecast(input)!;
    close(r.bleed,(100-loss)*33);
    close(r.hpLeft,10000-3300-1092.5);
    close(r.bloodLost,100-loss);
  }
  const kill=woundForecast({...scenario(),healthPercent:1})!;
  close(kill.direct,122.74);
  close(kill.bleed,0);
  assert.equal(kill.elapsed,0);
  assert.equal(woundForecast({...input,healthPercent:0}),null);
  assert.equal(woundForecast({...input,maxHp:null}),null);
});

test('hit threshold, direct pin wounds and automatic Hemomania apply to subsequent contacts',()=>{
  const input=scenario();
  const basic=attacks('tyrannosaurus')[0];
  const small={...basic,damage:122.73};
  assert.equal(woundForecast({...input,move:small})!.reason,'threshold');
  assert.equal(woundForecast({...input,move:{...basic,damage:122.74}})!.reason,'wound');
  const pin=attacks('troodon').find(m=>m.name==='Pinned venom pounce')!;
  const ticks=woundForecast({...input,move:pin})!;
  assert.ok(ticks.bleed!>0);
  assert.ok(ticks.hitsWithBleed!>200);
  input.attacker=adult('tyrannosaurus').actor;
  input.attacker.conditions.tiers.Hemomania=1;
  input.plan={count:2,interval:3};
  const two=woundForecast({...input,move:basic})!;
  close(two.direct,770+770*1.05);
  input.target.conditions.bleeding=true;
  close(woundForecast({...input,move:basic})!.direct,2*770*1.05);
});
