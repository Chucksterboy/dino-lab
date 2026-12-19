import { BLEED_HP_FRACTION, MAX_WOUNDED_BLEED_BONUS, woundBleedMultiplier } from './bleeding';
import { combatEstimate, mutationValue } from './nativeCombat';
import type { ArenaActor, ArenaConditions } from './nativeCombat';
import type { SpeciesAttack } from './species-attacks';

// EVRIMA 0.22.198. Each side is a separate series of successful body hits.
// The movement and vitals below belong to the animal receiving the wounds.
export const bleedMovement = {Resting:0.25, Standing:0.5, Walking:0.75, Trotting:1, Sprinting:1.5};
export type Movement = keyof typeof bleedMovement;
export type AttackPlan = {count:number; interval:number};
export const defaultPlan: AttackPlan = {count:1, interval:3};
export const maxPlanEvents = 20;

type ForecastInput = {
  move?: SpeciesAttack;
  attacker: ArenaActor;
  target: ArenaActor;
  maxHp: number | null;
  /** Already accounts for blood loss entered before the first attack. */
  healthPercent: number;
  movement: Movement;
  plan: AttackPlan;
};

type Wound = {rate:number; end:number};
type Snapshot = {hp:number; direct:number; bleed:number; time:number; hits:number};
type Fight = Snapshot & {blood:number; wounds:Wound[]; timeline?:Snapshot[]};
const fraction = (percent:number) => Math.min(1, Math.max(0, percent / 100));

function record({hp,direct,bleed,time,hits,timeline}: Fight) {
  if (!timeline) return;
  // A hit and the last second of the preceding interval can coincide.
  if (timeline.at(-1)?.time === time) timeline.pop();
  timeline.push({hp,direct,bleed,time,hits});
}

// UpdateBleedingEffect records the expiration of each wound separately.
// BloodDecay ticks once per second. Exact server tick phase is unknown.
export function woundSeconds(healthPercent:number, vitals:Pick<ArenaConditions,'stamina'|'hunger'|'water'>) {
  const reserves = fraction(healthPercent) + 2*fraction(vitals.stamina) + fraction(vitals.hunger) + fraction(vitals.water);
  return Math.round(200 - 25*reserves);
}

export function woundForecast(input: ForecastInput) {
  if (!input.move || input.maxHp == null || !Number.isFinite(input.maxHp) || input.maxHp <= 0 || !(input.healthPercent > 0)) return null;
  const {move, attacker, target, maxHp, healthPercent, movement, plan} = input;
  const initialHp = maxHp * fraction(healthPercent);
  const initial = combatEstimate(move.damage, attacker, target, maxHp, healthPercent, move.bypassCombatMutations);
  if (initial.first == null) return null;
  const effect = move.bleed;
  const c = target.conditions;
  const count = Math.max(1,Math.min(maxPlanEvents, Math.round(plan.count)));
  const interval = Math.max(1,Math.min(30, Math.round(plan.interval)));
  const pool = target.weight;
  const noWound = effect?.chance === 0 || effect?.multiplier === 0;
  const eligible = !noWound && (effect?.directWound || (effect?.chance ?? 0) > 0) &&
    effect?.multiplier != null && effect.multiplier > 0 && pool != null && pool > 0 &&
    Number.isFinite(pool) && target.diet !== 'Wildlife';
  const known = noWound || eligible;
  const maxBlood = eligible ? pool : 0;
  const startBlood = maxBlood * (1 - fraction(c.bloodLostPercent));
  const hpPerBlood = maxBlood > 0 ? BLEED_HP_FRACTION * maxHp / maxBlood : 0;
  const resistance = mutationValue('Epidermal Fibrosis',c.tiers['Epidermal Fibrosis']);
  const scale = bleedMovement[movement] * (1-resistance) * (effect?.multiplier ?? 0) / 100;
  const bleedingTarget = {...target,conditions:{...c, bleeding:true}};
  const fight:Fight = {hp:initialHp, blood:startBlood, direct:0, bleed:0, time:0, hits:0, wounds:[], timeline:[]};

  function advance(fight:Fight, until:number) {
    while (fight.hp > 0 && fight.blood > 0 && fight.wounds.length && fight.time < until) {
      const rate = fight.wounds.reduce((sum,w)=>sum+w.rate,0) * woundBleedMultiplier(100*fight.hp/maxHp);
      const damage = Math.min(fight.hp, Math.min(rate, fight.blood) * hpPerBlood);
      const lost = damage===fight.hp ? Math.min(fight.blood,damage/hpPerBlood) : Math.min(rate,fight.blood);
      fight.bleed += damage;
      fight.blood -= lost;
      fight.hp -= damage;
      fight.time++;
      fight.wounds = fight.wounds.filter(w=>w.end > fight.time);
      if (fight.timeline && (fight.time===10 || fight.time===30 || fight.time%60===0)) record(fight);
    }
    if (fight.hp > 0 && Number.isFinite(until)) fight.time = until;
  }

  function strike(fight:Fight) {
    const wounded = fight.wounds.length > 0 && fight.blood > 0;
    const damage = combatEstimate(move.damage,attacker,wounded ? bleedingTarget : target,
      maxHp,100*fight.hp/maxHp,move.bypassCombatMutations).first!;
    const applied = fight.hp-damage <= 4*Number.EPSILON*initialHp ? fight.hp : damage;
    fight.direct += applied;
    fight.hp -= applied;
    fight.hits++;
    record(fight);
    // Standard body contacts need 1% of the victim's maximum HP. Pin and
    // latch loops call the wound routine directly, skipping that roll.
    if (fight.hp > 0 && fight.blood > 0 && damage > 0 && (effect?.directWound || damage >= maxHp/100)) {
      fight.wounds.push({rate:damage*scale, end:fight.time+woundSeconds(100*fight.hp/maxHp,c)});
    }
  }

  function finish(fight:Fight, capture:boolean) {
    const result = {...fight, timeline:capture ? fight.timeline : undefined};
    advance(result,Infinity);
    record(result);
    return result;
  }

  // Count the fewest attacks needed if the last wounds are left to bleed.
  // Trying a finish never advances the ongoing sequence or re-applies prior loss.
  let lethal:number|null = null;
  let projection:Fight|undefined;
  // Pin and latch ticks can be tiny compared with the largest adults. For
  // extreme hatchling matchups keep the projection and label the baseline.
  const canSimulate = startBlood > 0 && (initial.events ?? 0) <= (effect?.directWound ? 5000 : 200);
  const limit = canSimulate ? Math.max(count,initial.events ?? count) : count;
  for (let i=1;i<=limit;i++) {
    advance(fight,(i-1)*interval);
    if (fight.hp <= 0) break;
    strike(fight);
    // Even at the highest injury bonus these wounds cannot exceed this loss.
    const couldKill = !lethal && fight.hp <= fight.blood * hpPerBlood &&
      fight.hp <= hpPerBlood * (1+MAX_WOUNDED_BLEED_BONUS) * fight.wounds.reduce((sum,w)=>sum+w.rate*(w.end-fight.time),0);
    const capture = i===count || (i<count && fight.hp<=0);
    if (capture || couldKill || fight.hp<=0) {
      const settled = finish(fight,capture);
      if (settled.hp <= 0 && !lethal) lethal = i;
      if (capture) {
        projection = settled;
        fight.timeline = undefined;
      }
    }
    if (projection && (lethal || !canSimulate)) break;
  }
  const result = projection ?? finish(fight,true);
  const reason = !known ? 'unknown' : noWound ? 'none' : startBlood===0 ? 'empty'
    : result.bleed > 0 ? 'wound' : result.hp <= 0 ? 'fatal' : 'threshold';
  return {
    direct:result.direct, bleed:known ? result.bleed : null, total:result.direct+result.bleed,
    hpLeft:result.hp, hits:result.hits, elapsed:result.time, reason,
    timeline:result.timeline ?? [],
    bloodLost:maxBlood>0 ? 100*(startBlood-result.blood)/maxBlood : 0,
    hitsWithBleed:known ? (lethal ?? (!fight.bleed ? initial.events : null)) : null,
  };
}
