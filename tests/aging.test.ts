import test from 'node:test';
import assert from 'node:assert/strict';
import { getSample, getSpecies, playableSpecies, wildlifeSpecies } from '../src/data/index.ts';
import { ageTimeline, ageProgress, agedSample, agingFactors, bloodAdjustedTime } from '../src/lib/aging.ts';
import { bleedDamage } from '../src/lib/bleeding.ts';

function close(value: number | null | undefined, expected: number) {
  assert.ok(value != null && Math.abs(value - expected) < 1e-8, `${value} expected ${expected}`);
}

test('Prime reaches full stats at 100% and ages on its own clock for every playable', () => {
  for (const s of playableSpecies) {
    const time = ageTimeline(s, 'Prime')!;
    assert.ok(time, s.name);
    close(time.plateau, time.base * .3);
    close(time.end, time.base * .65);
    const growing = getSample(s, 99, 'Prime')!;
    assert.equal(agedSample(s, growing, time.end), growing);
    const adult = getSample(s, 100, 'Prime')!;
    for (const minutes of [0, time.plateau, -1, NaN]) assert.equal(agedSample(s, adult, minutes), adult);
    const initialHP = adult.values.hp!;
    const first = agedSample(s, adult, time.plateau + time.decline * .5);
    close(first.values.hp, initialHP * .95);
    close(first.values.bite, adult.values.bite! * .975);
    close(first.defensePower, .95);
    close(ageProgress(s, 'Prime', time.end + 100), 1);
    const after = agedSample(s, adult, time.end);
    close(after.values.hp, initialHP * .9);
    close(after.values.weight, adult.values.weight!);
    close(after.values.bite, adult.values.bite! * .95);
    close(after.attackPower, adult.attackPower! * .95);
    close(after.defensePower, .90);
    close(after.values.speed, adult.values.speed! * .9);
    close(after.values.sprint, after.values.speed!);
    close(after.values.maxStamina, adult.values.maxStamina! * .85);
    close(after.values.staminaDrain, adult.values.staminaDrain! / 1.25);
    close(after.values.staminaRest, adult.values.staminaRest! / .8);
    close(after.values.healthRest, adult.values.healthRest! / .9);
    assert.equal(getSample(s,100,'Prime')!.values.hp, initialHP, 'base sample must stay shared and unchanged');
    const frail = ageTimeline(s, 'Frail')!;
    close(frail.plateau, time.base * .2);
    close(frail.end, time.base * .45);
    const standard = getSample(s, 100, 'Frail')!;
    close(agedSample(s, standard, frail.end).values.hp, standard.values.hp! * .8);
  }
  for (const wildlife of wildlifeSpecies) assert.equal(ageTimeline(wildlife,'Prime'),null);
});

test('all twelve stat modifiers interpolate to the native Prime and standard limits', () => {
  assert.deepEqual(agingFactors('Prime',1), {
    SprintSpeed:.9, Acceleration:.85, TurnRate:.85, MaxStamina:.85, StaminaRecovery:.8,
    StaminaConsumption:1.25, Attack:.95, MaxHealth:.9, Healing:.9, Defense:.9, BleedResistance:.9, FractureResistance:.9
  });
  assert.deepEqual(agingFactors('Frail',1), {
    SprintSpeed:.85, Acceleration:.75, TurnRate:.8, MaxStamina:.8, StaminaRecovery:.75,
    StaminaConsumption:1.5, Attack:.9, MaxHealth:.8, Healing:.8, Defense:.85, BleedResistance:.8, FractureResistance:.8
  });
});

test('Baryonyx keeps Prime stats for 118m 30s, then reaches full decay after 256m 45s', () => {
  const s = getSpecies('Baryonyx')!;
  const time = ageTimeline(s,'Prime')!;
  close(time.plateau*60,7110);
  close(time.end*60,15405);
  const start = getSample(s,100,'Prime')!;
  const after = agedSample(s,start,time.end);
  close(getSample(s,75,'Prime')!.values.bite,150);
  close(start.values.bite,165);
  close(after.values.bite,156.75);
  close(after.values.hp,1821.6);
  close(bleedDamage(50,after.values.hp!),300.564);
  close(bloodAdjustedTime('fastSwimDuration',after.values.fastSwimDuration,50),start.values.fastSwimDuration! / 1.25 / 1.5);
  close(bloodAdjustedTime('slowSwimDuration',-80,0),-80);
  assert.equal(bloodAdjustedTime('staminaDrain',null,50),null);
  close(bloodAdjustedTime('oxygen',120,10),120);
});
