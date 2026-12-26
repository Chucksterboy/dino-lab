import { usePageState } from '../lib/navigation';
import type { Species, State } from '../data';
import sharpening from '../data/raw/native-claw-sharpening.json';
import { getSample } from '../data';
import { agedSample } from '../lib/aging';
import { num } from '../lib/ui';
import { speciesAttacks } from '../lib/species-attacks';
import type { SpeciesAttack } from '../lib/species-attacks';
import { attackInputs, combatAbilities } from '../lib/species-capabilities';
import { BLEED_HP_FRACTION, MAX_BLOOD_LOSS_STAMINA_MULTIPLIER, MAX_WOUNDED_BLEED_BONUS, woundStrengthAtHealth } from '../lib/bleeding';

export function attackAmount(move: SpeciesAttack): string {
  return `${num(move.damage, 4)} HP per ${move.unit}`;
}

export function ClawToggle({attacks, checked, onChange, label='Sharpened claws'}: {
  attacks: SpeciesAttack[]; checked: boolean; onChange: (value:boolean)=>void; label?: string;
}) {
  const strike = attacks.find(move => move.clawDamage);
  if (!strike?.clawDamage) return null;
  const {normal, sharpened} = strike.clawDamage;
  return <label className="claw-toggle" title="Compare dull and fully sharpened claws before mutations. The bonus fades in game.">
    <input type="checkbox" role="switch" aria-label={label} checked={checked} onChange={event=>onChange(event.target.checked)}/>
    <span>Sharpened claws <b>+{sharpening.bonusFraction * 100}%</b></span>
    <span className="claw-preview" aria-live="polite">{strike.name} <strong>{num(strike.damage,4)} HP</strong>
      {checked && <b>(+{num(sharpened-normal,4)})</b>}
    </span>
  </label>;
}

export function AttackBleed({move, targetHealth = 100}: {move: SpeciesAttack; targetHealth?: number}) {
  const {chance, multiplier} = move.bleed ?? {};
  if (chance == null && multiplier == null) return null;
  return <div className="attack-bleed">
    {chance != null && <span>Base bleed chance <b>{num(chance * 100, 2)}%</b></span>}
    {chance !== 0 && multiplier != null && <span>Wound strength <b>{num(multiplier, 2)}×</b></span>}
    {move.bleed?.nativeDefault && <span title="A species-specific override could not be verified.">Estimated from base ability</span>}
    {chance !== 0 && multiplier != null && multiplier > 0 && targetHealth > 0 && targetHealth < 50 &&
      <span title="Relative wound strength before resistance and clotting.">At {num(targetHealth,2)}% health <b>{num(woundStrengthAtHealth(multiplier, targetHealth),4)}×</b></span>}
    {chance != null && chance > 0 && move.directional && <span>Attack direction affects bleed chance.</span>}
  </div>;
}

export function BleedingGuide() {
  return <details className="bleeding-guide">
    <summary>Losing all your blood costs {BLEED_HP_FRACTION * 100}% of max health</summary>
    <p>Every 10% of blood lost takes 3.3% of max health. Half of that damage becomes locked health. It only counts once.</p>
    <p>Below 50% health, wounds bleed more. At 10% health or less, bleeding increases by {MAX_WOUNDED_BLEED_BONUS * 100}%. Reaching zero blood alone is no longer fatal.</p>
    <p>At half blood, attacks and movement cost 1.5× stamina. At zero blood they cost {MAX_BLOOD_LOSS_STAMINA_MULTIPLIER}×. This includes flying and swimming.</p>
    <p>Combat Arena estimates each wound separately. Most hits need to deal at least 1% of the target’s max HP to cause bleeding. Some pounce and pin attacks apply wounds directly.</p>
    <p>Wounds bleed faster while sprinting and slower while resting. Health, stamina, food and water affect how long they last. The estimate holds movement and reserves steady while HP falls.</p>
  </details>;
}

function MoveFacts({facts}: {facts?: {label:string; value:string}[]}) {
  if (!facts?.length) return null;
  return <dl className="capability-facts">{facts.map(fact =>
    <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
  )}</dl>;
}

function AttackDetails({move,guide}: {move:SpeciesAttack;guide:ReturnType<typeof attackInputs>}) {
  const {timing,movement,end,limits,conditions} = guide;
  const columns = [
    {label:'Contact', facts:timing}, {label:'Movement', facts:movement}, {label:'End delay', facts:end},
  ].filter(column => column.facts?.length);
  const angles = [...new Set(columns.flatMap(column => column.facts?.map(fact => fact.label) ?? []))];
  const compare = columns.length > 1 && angles.length > 1 && end?.[0].label !== 'End delay';
  return <>
    {timing && <>
      <p>{move.abilities?.includes('GA_DirectionalHypsilophodonSpit')
        ? 'Time from the start of the animation to release. Travel time depends on distance.'
        : 'When the attack checks for contact after the animation starts. A range can still deal just one hit.'}</p>
      {!compare && <MoveFacts facts={timing}/>}
    </>}
    {movement && <>
      <p>Movement shows how long the attack moves your dinosaur.</p>
      {!compare && <MoveFacts facts={movement}/>}
    </>}
    {end && <p>The end delay is separate from the cooldown. Don’t add it to the contact time.</p>}
    {end && !compare && <MoveFacts facts={end}/>}
    {compare && <div className="attack-times">
      <table aria-label={move.name + ' timing by direction'}>
        <thead><tr><th scope="col">Aim</th>{columns.map(c => <th key={c.label} scope="col">{c.label}</th>)}</tr></thead>
        <tbody>{angles.map(angle => <tr key={angle}>
          <th scope="row">{angle}</th>
          {columns.map(c => <td key={c.label}>{c.facts?.find(fact => fact.label === angle)?.value ?? '—'}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    {limits && <>
      <p>Base target weight limits at your current weight. Resistance and the way you land the hit can change the outcome.</p>
      <MoveFacts facts={limits}/>
    </>}
    {!!conditions?.length && <p>{conditions.join(' ')}</p>}
  </>;
}

export function ArenaAttackGuide({id,move,weight}: {id:string; move:SpeciesAttack; weight?:number|null}) {
  const guide = attackInputs(id,move,weight);
  const {control,facts,timing,end,movement,limits,conditions} = guide;
  if (!facts.length && !timing && !end && !movement && !limits && !conditions?.length) return null;
  return <details className="arena-attack-guide">
    <summary>Attack details</summary>
    {control && <span className="capability-control">{control}</span>}
    <MoveFacts facts={facts}/>
    <AttackDetails move={move} guide={guide}/>
  </details>;
}

export function SpeciesAttacks({specimen, growth, state, bite, ageMinutes=0}: {specimen: Species; growth: number; state: State; bite: number | null; ageMinutes?:number}) {
  const [sharpened,setSharpened] = usePageState('sharpened', false);
  const base = getSample(specimen, growth, state);
  const sample = base && agedSample(specimen, base, ageMinutes);
  const attacks = speciesAttacks(specimen, growth, bite, state, undefined, sample, sharpened);
  const abilities = combatAbilities(specimen, growth, state, sample);
  const linked = new Map(attacks.filter(m => abilities.some(a => a.attackId === m.id)).map(m => [m.id,m]));
  return <section className="panel species-attacks" aria-label={specimen.name + ' capabilities'}>
    {specimen.kind === 'playable' && <BleedingGuide/>}
    <ClawToggle attacks={attacks} checked={sharpened} onChange={setSharpened}/>
    {attacks.length || abilities.length ? <div className="species-attack-grid">
      {abilities.map(move => <article key={move.name} className="species-attack-card">
        <div className="species-attack-title"><h3>{move.name}</h3></div>
        {move.control && <span className="capability-control">{move.control}</span>}
        <p>{move.summary}</p>
        {move.attackId && linked.has(move.attackId) && <AttackBleed move={linked.get(move.attackId)!}/>}
        <MoveFacts facts={move.facts}/>
        {move.details && <details>
          <summary>{move.details.title}</summary>
          {move.details.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </details>}
      </article>)}
      {attacks.filter(move => !linked.has(move.id)).map(move => {
        const guide = attackInputs(specimen.id, move, sample?.values.weight);
        const {control, facts, timing, end, movement, limits} = guide;
        return <article key={move.id} className="species-attack-card" data-move-type="damage">
        <div className="species-attack-title"><h3>{move.name}</h3><strong>{attackAmount(move)}</strong></div>
        {control && <span className="capability-control">{control}</span>}
        <p>{move.summary}</p>
        <AttackBleed move={move}/>
        <MoveFacts facts={facts}/>
        <details><summary>{timing || end || movement ? 'Damage and timing' : limits ? 'Damage and weight limits' : 'Damage details'}</summary>
          <AttackDetails move={move} guide={guide}/>
          <p>{move.detail ? move.detail+' Assumes a target defense power of 1.' : move.biteRatio == null ? 'Damage is fixed.'
            : move.biteRatio===1 ? 'Damage equals bite force at full health.'
            : `Each ${move.unit} deals ${num(move.biteRatio, 4)}× your bite force at full health.`}</p>
        </details>
      </article>;
    })}</div> : <p>No known attacks or abilities for {specimen.name}.</p>}
  </section>;
}
