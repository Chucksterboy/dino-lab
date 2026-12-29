import { usePageState } from '../lib/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowDownUp, ArrowUp, Check, Plus, RotateCcw, Search, Settings2, X } from 'lucide-react';
import { minimumSampleGrowth, dataset, formatDuration, formatMetric, getSample, getSpecies, isRemovedSpeciesId, metricByKey, metrics, species } from '../data';
import type { Metric, Species, State } from '../data';
import { accentOf, num, comparisonDifference as percentDifference } from '../lib/ui';
import { FRACTURE_BITE_MULTIPLIER, sampleSprintDuration } from '../lib/calculations';
import { GrowthChart, ScatterChart } from './Chart';
import { AgeControl, elapsed } from './AgeControl';
import { BloodControl } from './BloodControl';
import { agedSample, ageTimeline, bloodAdjustedTime } from '../lib/aging';
import { bleedDamage } from '../lib/bleeding';

type ViewProps = { onSelect: (specimen: Species) => void; notify: (message: string) => void };
type Selection = { speciesId: string; growth: number; state: State };
type SelectionInput = { speciesId: string; growth: number; state: State; source?: unknown; column?: unknown };
type Slot = Selection & { id: string; fractured: boolean; ageMinutes: number; bloodPercent: number };
type RowConfig = Record<string, Selection>;
const COMPARISON_KEY = 'dino-lab-comparison-v1';
const TABLE_KEY = 'dino-lab-table-v1';
// Keep the specimen colour consistent across the card, table and chart.
const COLORS = ['#b8ee75', '#7ed6c6', '#e9ad7f', '#c8b3ef', '#78b8ea', '#e59da6']
  .map((color, i) => `var(--comparison-slot-${i + 1}, ${color})`);
const CORE_KEYS = ['weight', 'bite', 'speed', 'hp'];
const MAX_SPRINT_DURATION: Metric = { key: 'maximumSprintDuration', label: 'Sprint time (100 stamina)', unit: 's', group: 'core', sourceColumn: 'Sprint (s)' };
const BLEED_DAMAGE: Metric = { key:'bleedDamage', label:'HP lost to bleeding', unit:'HP', group:'core', sourceColumn:'Blood loss' };
const ageMetrics: Metric[] = [
  ['plateau', 'Full stats last'], ['decline', 'Decay takes'], ['end', 'Full decay after'],
].map(([key, label]) => ({key, label, unit:'s', group:'survival', sourceColumn:'Aging'}));
const isAgeTime = (key: string): key is 'plateau' | 'decline' | 'end' => ageMetrics.some(metric=>metric.key===key);
// The data exports sprint speed and standing stamina recovery under two keys each.
// Show them once when combining stat groups, and once within the recovery table.
const comparisonMetrics = metrics.filter(metric => metric.key !== 'sprint' && metric.key !== 'staminaStand');
const chartMetrics = comparisonMetrics.filter(metric => metric.group === 'core' || metric.group === 'movement');

function statLabel(metric: Metric) {
  return metric.key === 'staminaDrain' ? 'Sprint rate (100 stamina)' : metric.label;
}

function statTitle(metric: Metric, value: number | null, fractured = false) {
  if (value === null) return 'Unavailable';
  const reading = `${value} ${metric.unit}`.trimEnd();
  if (metric.key === 'staminaDrain') return `Time to use 100 stamina at the adjusted reference sprint rate (${reading})`;
  if (fractured && metric.key === 'bite') return `Bite force after a head fracture (${reading})`;
  return reading;
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? `slot-${Date.now()}-${Math.random().toString(36).slice(2)}`;
function normalizeSelection(input: SelectionInput): Selection {
  const specimen = getSpecies(input.speciesId) ?? species[0];
  const state: State = input.state === 'Frail' ? 'Frail' : 'Prime';
  const growth = Math.max(minimumSampleGrowth(specimen), Math.min(100, Number.isFinite(input.growth) ? input.growth : 75));
  const sample = getSample(specimen, growth, state);
  return { speciesId: specimen.id, state, growth: sample?.growth ?? growth };
}

function initialSelection(specimen: Species): Selection {
  return normalizeSelection({ speciesId: specimen.id, growth: 75, state: 'Prime' });
}

function patchedSelection(previous: Selection, patch: Partial<Selection>): Selection {
  return normalizeSelection({ ...previous, ...patch });
}

function valueFor(selection: Selection, key: string, bloodPercent=100, ageMinutes=0): number | null {
  const specimen = getSpecies(selection.speciesId)!;
  if (isAgeTime(key)) {
    const time = ageTimeline(specimen, selection.state);
    return time ? time[key] * 60 : null;
  }
  const base = getSample(specimen, selection.growth, selection.state);
  if (!base) return null;
  const sample = agedSample(specimen, base, ageMinutes);
  if (key === BLEED_DAMAGE.key) {
    return specimen.kind === 'playable' && sample.values.hp != null ? bleedDamage(100 - bloodPercent, sample.values.hp) : null;
  }
  const value = key === MAX_SPRINT_DURATION.key ? sampleSprintDuration(sample) : sample.values[key] ?? null;
  return bloodAdjustedTime(key, value, bloodPercent);
}

function comparisonValueFor(slot: Slot, key: string): number | null {
  const value = valueFor(slot, key, slot.bloodPercent, slot.ageMinutes);
  return slot.fractured && key === 'bite' && value !== null ? value * FRACTURE_BITE_MULTIPLIER : value;
}

function SpeciesOptions() {
  return <>{(['playable', 'wildlife'] as const).map(kind => <optgroup key={kind} label={kind === 'playable' ? 'Playable species' : 'Wildlife'}>{species.filter(item => item.kind === kind).map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</optgroup>)}</>;
}

function GrowthNumber({ growth, minimum, onGrowth, label }: { growth: number; minimum: number; onGrowth: (growth: number) => void; label: string }) {
  const [draft, setDraft] = useState(String(growth));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setDraft(String(growth)); }, [growth]);
  return <input type="number" aria-label={label} min={minimum} max="100" step="1" inputMode="numeric" value={draft} onFocus={() => { focused.current = true; }} onChange={event => setDraft(event.target.value)} onBlur={() => { focused.current = false; const value = draft.trim() === '' ? NaN : Number(draft); if (Number.isFinite(value)) { const next = Math.round(Math.max(minimum, Math.min(100, value))); setDraft(String(next)); onGrowth(next); } else setDraft(String(growth)); }} onKeyDown={event => { if (event.key === 'Escape') { setDraft(String(growth)); focused.current = false; event.currentTarget.blur(); } }} />;
}

function SelectionControls({ value, onChange }: { value: Selection; onChange: (patch: Partial<Selection>) => void }) {
  const specimen = getSpecies(value.speciesId)!;
  const fixed = specimen.kind === 'wildlife';
  return <div className="selection-controls">
    <label className="control-field"><span>Condition</span><select aria-label={`${specimen.name} condition`} value={value.state} onChange={event => onChange({ state: event.target.value as State })}><option>Prime</option><option>Frail</option></select></label>
    <div className="growth-control">
      <div className="data-line">
        <span>{fixed ? 'Fixed growth' : 'Growth'}</span>
        {fixed ? <strong>{num(value.growth, 5)}%</strong> : <label className="growth-number"><GrowthNumber minimum={minimumSampleGrowth(specimen)} growth={value.growth} label={`${specimen.name} growth percentage`} onGrowth={growth => onChange({ growth })} /><span>%</span></label>}
      </div>
      {!fixed && <input type="range" aria-label={`${specimen.name} growth`} min={minimumSampleGrowth(specimen)} max="100" step="1" value={value.growth} onChange={event => onChange({ growth: Number(event.target.value) })} />}
    </div>
  </div>;
}

function parseComparison(text: string): Slot[] {
  const input: unknown = JSON.parse(text);
  if (!input || typeof input !== 'object' || !('slots' in input) || !Array.isArray(input.slots) || input.slots.length > 6) throw new Error('Choose a comparison with up to six entries.');
  return input.slots.filter((item:unknown)=>!(item&&typeof item==='object'&&'speciesId' in item&&typeof item.speciesId==='string'&&isRemovedSpeciesId(item.speciesId))).map((item: unknown) => {
    if (!item || typeof item !== 'object') throw new Error('This comparison includes an invalid entry.');
    const row = item as Record<string, unknown>;
    const specimen = typeof row.speciesId === 'string' ? getSpecies(row.speciesId) : undefined;
    if (!specimen || !['Prime', 'Frail'].includes(String(row.state)) || typeof row.growth !== 'number' || !Number.isFinite(row.growth)) throw new Error('Check the species, condition and growth in this comparison.');
    const selection = normalizeSelection(row as unknown as Selection);
    const time = selection.growth === 100 && ageTimeline(specimen, selection.state);
    const ageMinutes = time && typeof row.ageMinutes === 'number' && Number.isFinite(row.ageMinutes) ? Math.max(0,Math.min(row.ageMinutes,time.end)) : 0;
    const bloodPercent = specimen.kind === 'playable' && typeof row.bloodPercent === 'number' && Number.isFinite(row.bloodPercent) ? Math.max(0,Math.min(100,row.bloodPercent)) : 100;
    return { ...selection, id: uid(), fractured: specimen.kind === 'playable' && row.fractured === true, ageMinutes, bloodPercent };
  });
}

function initialSlot(specimen: Species): Slot {
  return { ...initialSelection(specimen), id: uid(), fractured: false, ageMinutes: 0, bloodPercent: 100 };
}

function defaultSlots(): Slot[] {
  return ['allosaurus', 'carnotaurus', 'ceratosaurus'].flatMap(id => { const specimen = getSpecies(id); return specimen ? [initialSlot(specimen)] : []; });
}

function loadSlots(): Slot[] {
  try { const saved = localStorage.getItem(COMPARISON_KEY); if (saved) return parseComparison(saved); } catch { /* A stale saved configuration should not block startup. */ }
  return defaultSlots();
}

function serializeSlots(slots: Slot[]) {
  return JSON.stringify({ application: 'Dino Lab', version: 1, snapshot: dataset.importedAt, slots: slots.map(({ id: _id, ...selection }) => selection) }, null, 2);
}

export function CompareView({ onSelect, notify }: ViewProps) {
  const [slots, setSlots] = useState<Slot[]>(loadSlots);
  const [addSpecies, setAddSpecies] = usePageState('addSpecies', 'tyrannosaurus');
  const [chartMetric, setChartMetric] = usePageState('chartMetric', 'weight');
  const [log, setLog] = usePageState('log', false);
  const [allMetrics, setAllMetrics] = usePageState('allMetrics', false);
  const pendingConsumed = useRef(false);
  useEffect(() => {
    if (pendingConsumed.current) return;
    pendingConsumed.current = true;
    let pending: string | null = null;
    try { pending = localStorage.getItem('dinolab-compare-add'); localStorage.removeItem('dinolab-compare-add'); } catch { return; }
    const specimen = pending ? getSpecies(pending) : undefined;
    if (!specimen) return;
    if (slots.length >= 6) { notify('Remove one selection to add another.'); return; }
    setSlots(previous => [...previous, initialSlot(specimen)].slice(0, 6));
    notify(`${specimen.name} added.`);
  }, [notify, slots.length]);
  useEffect(() => { try { localStorage.setItem(COMPARISON_KEY, serializeSlots(slots)); } catch { /* Storage may be disabled. */ } }, [slots]);
  const changeSlot = (id: string, patch: Partial<Omit<Slot,'id'>>) => setSlots(previous => previous.map(slot => {
    if (slot.id !== id) return slot;
    const selection = patchedSelection(slot, patch);
    const fractured = slot.speciesId === selection.speciesId && (patch.fractured ?? slot.fractured);
    const same = slot.speciesId === selection.speciesId;
    const ageMinutes = same && selection.growth === 100 && selection.state === slot.state ? patch.ageMinutes ?? slot.ageMinutes : 0;
    const bloodPercent = same ? patch.bloodPercent ?? slot.bloodPercent : 100;
    return { ...selection, id, fractured, ageMinutes, bloodPercent };
  }));
  const showBleeding = slots.some(slot=>slot.bloodPercent < 100);
  const comparedMetrics = (allMetrics ? [...comparisonMetrics,...ageMetrics] : chartMetrics).flatMap(metric => {
    if (metric.key === 'speed') return [metric, MAX_SPRINT_DURATION];
    if (metric.key === 'hp' && showBleeding) return [metric, BLEED_DAMAGE];
    return [metric];
  });
  return <div className="analysis-view compare-view">
    <div className="page-header">
      <h1 className="page-heading">Compare species</h1>
      <div className="header-actions">
        <button className="btn" onClick={() => { setSlots(defaultSlots()); notify('Comparison reset.'); }}><RotateCcw size={15} /> Reset</button>
      </div>
    </div>
    <div className="panel comparison-builder">
      <div className="add-specimen-row">
        <select aria-label="Species to add" title="Add a species twice to compare life stages." value={addSpecies} onChange={event => setAddSpecies(event.target.value)}>
          <SpeciesOptions />
        </select>
        <button className="btn btn-primary" disabled={slots.length >= 6} onClick={() => { const specimen = getSpecies(addSpecies); if (specimen) setSlots(previous => [...previous, initialSlot(specimen)].slice(0, 6)); }}>
          <Plus size={16} /> Add species
        </button>
        <span className="comparison-count muted" aria-live="polite">{slots.length} of 6</span>
        <button className="btn" onClick={() => setSlots([])} disabled={!slots.length}>Clear all</button>
      </div>
      <div className="comparison-slots">
        {slots.map(({ id, fractured, bloodPercent, ageMinutes, ...selection }, index) => { const specimen = getSpecies(selection.speciesId)!; return <div className="comparison-slot" key={id} style={{ borderTop: `2px solid ${COLORS[index]}`, padding: 16 }}>
          <div className="slot-picker">
            <select className="specimen-select" aria-label={`Species in comparison slot ${index + 1}`} value={selection.speciesId} onChange={event => changeSlot(id, { speciesId: event.target.value })}>
              <SpeciesOptions />
            </select>
            <button className="btn-icon" aria-label={`Remove ${specimen.name} from comparison slot ${index + 1}`} onClick={() => setSlots(previous => previous.filter(item => item.id !== id))}>
              <X size={15} />
            </button>
          </div>
          <SelectionControls value={selection} onChange={patch => changeSlot(id, patch)} />
          {selection.growth===100 && <AgeControl specimen={specimen} state={selection.state} minutes={ageMinutes} onChange={next=>changeSlot(id,{ageMinutes:next})}/>}
          {specimen.kind==='playable' && <BloodControl percent={bloodPercent} label={`Blood remaining in comparison slot ${index+1}`} onChange={next=>changeSlot(id,{bloodPercent:next})}/>}
          <div className="slot-foot">
            {specimen.kind === 'playable' && <label className="checkbox-control" style={{marginRight: 'auto'}} title="A head fracture halves bite force."><input type="checkbox" aria-label={`Fractured in comparison slot ${index + 1}`} checked={fractured} onChange={event => changeSlot(id, {fractured: event.target.checked})}/> Fractured</label>}
            <button className="text-button" onClick={() => onSelect(specimen)}>View profile</button>
          </div>
        </div>; })}
      </div>
    </div>

    {slots.length > 0 && <div className="comparison-results">
      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>Stats</h2>
            {slots.length > 1 && <p className="muted">Percentages show the difference from the first selection.</p>}
          </div>
          <label className="checkbox-control">
            <input type="checkbox" aria-label="Include survival & recovery" checked={allMetrics} onChange={event => setAllMetrics(event.target.checked)} />
            Include survival & recovery
          </label>
        </div>
        <div data-history-scroll className="table-wrap">
          <table className="comparison-table">
            <thead><tr>
              <th>Metric</th>
              {slots.map((slot, index) => <th key={slot.id}>
                <span style={{ color: COLORS[index] }}>{getSpecies(slot.speciesId)!.name}</span>
                <small>{num(slot.growth, 5)}% · {slot.state}{slot.fractured && ' · Fractured'}</small>
                {slot.ageMinutes>0 && <small>{elapsed(slot.ageMinutes)} at full growth</small>}
                {slot.bloodPercent<100 && <small>{slot.bloodPercent}% blood left</small>}
                {index === 0 && slots.length > 1 && <small>Reference</small>}
              </th>)}
            </tr></thead>
            <tbody>{comparedMetrics.map((metric, metricIndex) => {
              const groupStart = metricIndex === 0 || comparedMetrics[metricIndex - 1].group !== metric.group;
              const reference = comparisonValueFor(slots[0], metric.key);
              return <tr className={groupStart ? 'metric-group-start' : ''} key={metric.key}>
                <th><span>{statLabel(metric)}{metric.uncertain ? ' *' : ''}</span></th>
                {slots.map((slot, index) => {
                  const value = index === 0 ? reference : comparisonValueFor(slot, metric.key);
                  const difference = percentDifference(value, reference);
                  return <td key={slot.id} title={statTitle(metric, value, slot.fractured)}>
                    <strong>{metric.unit==='s' ? formatDuration(value) : metric===BLEED_DAMAGE && value!=null ? num(value,2)+' HP' : formatMetric(value, metric.key)}</strong>
                    {index > 0 && difference !== null && <small className="comparison-delta">{difference}</small>}
                  </td>;
                })}
              </tr>;
            })}</tbody>
          </table>
        </div>
      </div>
      <div className="section-heading chart-section-heading">
        <div>
          <h2>Growth charts</h2>
          <p className="muted">Click a chart to change growth.{slots.some(slot=>slot.ageMinutes>0)&&' Curves show stats before aging.'}</p>
        </div>
        <div className="header-actions">
          <select aria-label="Comparison chart metric" value={chartMetric} onChange={event => setChartMetric(event.target.value)}>
            {chartMetrics.map(metric => <option key={metric.key} value={metric.key}>{metric.label}</option>)}
          </select>
          <label className="checkbox-control"><input type="checkbox" checked={log} onChange={event => setLog(event.target.checked)} /> Log scale</label>
        </div>
      </div>
      <div className="comparison-chart-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(310px,1fr))', gap: 16 }}>
        {slots.map((slot, index) => {
          const specimen = getSpecies(slot.speciesId)!;
          return <div className="panel" key={slot.id}>
            <div className="section-heading">
              <h3 style={{ color: COLORS[index] }}>{specimen.name}</h3>
              <span className="tag">{slot.state}{slot.fractured && chartMetric === 'bite' && ' · Fractured'}</span>
            </div>
            <GrowthChart specimen={specimen} metric={chartMetric} growth={slot.growth} state={slot.state} fractured={slot.fractured} log={log} compact onGrowth={growth => changeSlot(slot.id, { growth })} />
          </div>;
        })}
      </div>
    </div>}
  </div>;
}

function defaultRows(): RowConfig {
  return Object.fromEntries(species.map(specimen => [specimen.id, initialSelection(specimen)]));
}

function loadRows(): RowConfig {
  const defaults = defaultRows();
  try { const saved = JSON.parse(localStorage.getItem(TABLE_KEY) ?? '{}') as RowConfig; for (const [id, value] of Object.entries(saved)) if (getSpecies(id) && value && typeof value === 'object') defaults[id] = normalizeSelection({ ...value, speciesId: id }); } catch { /* Default rows survive malformed stored state. */ }
  return defaults;
}

const TABLE_GROUPS: { id: string; label: string; keys: string[] }[] = [
  { id: 'core', label: 'Core stats', keys: ['weight', 'bite', 'speed', 'hp', 'trot', 'fastSwim'] },
  { id: 'movement', label: 'Movement', keys: metrics.filter(metric => metric.group === 'movement').map(metric => metric.key) },
  { id: 'survival', label: 'Stamina & survival', keys: ['staminaDrain', 'fastSwimDuration', 'slowSwimDuration', 'hunger', 'thirst', 'oxygen', 'maxStamina'] },
  { id: 'aging', label: 'Aging after 100%', keys: ageMetrics.map(metric=>metric.key) },
  { id: 'recovery', label: 'Recovery', keys: comparisonMetrics.filter(metric => metric.group === 'recovery').map(metric => metric.key) },
];

export function TableView({ onSelect, notify }: ViewProps) {
  const [rows, setRows] = useState<RowConfig>(loadRows);
  const [bloodPercent, setBloodPercent] = usePageState('bloodPercent', 100);
  const [query, setQuery] = usePageState('query', '');
  const [kind, setKind] = usePageState<'all' | 'playable' | 'wildlife'>('kind', 'playable');
  const [group, setGroup] = usePageState('group', 'core');
  const [sort, setSort] = usePageState<{ key: string; direction: 1 | -1 }>('sort', { key: 'weight', direction: -1 });
  const [bulkOpen, setBulkOpen] = usePageState('bulkOpen', false);
  const [bulkGrowth, setBulkGrowth] = usePageState('bulkGrowth', 75);
  const [bulkState, setBulkState] = usePageState<State>('bulkState', 'Prime');
  const [showScatter, setShowScatter] = usePageState('showScatter', false);
  const [scatterPeak, setScatterPeak] = usePageState('scatterPeak', false);
  const [scatterState, setScatterState] = usePageState<State>('scatterState', 'Prime');
  const [scatterGrowth, setScatterGrowth] = usePageState('scatterGrowth', 100);
  const [scatterLog, setScatterLog] = usePageState('scatterLog', true);
  useEffect(() => { try { localStorage.setItem(TABLE_KEY, JSON.stringify(rows)); } catch { /* Storage can be disabled. */ } }, [rows]);
  const visibleMetrics: Metric[] = group === 'aging' ? ageMetrics : (TABLE_GROUPS.find(item => item.id === group)?.keys ?? CORE_KEYS).map(key => metricByKey[key]).filter(Boolean);
  const filtered = useMemo(() => species.filter(specimen => (kind === 'all' || specimen.kind === kind) && [specimen.name, ...specimen.aliases].some(name => name.toLowerCase().includes(query.trim().toLowerCase()))), [kind, query]);
  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    if (sort.key === 'name') return a.name.localeCompare(b.name) * sort.direction;
    const av = valueFor(rows[a.id], sort.key, bloodPercent); const bv = valueFor(rows[b.id], sort.key, bloodPercent);
    if (av === null) return bv === null ? a.name.localeCompare(b.name) : 1;
    if (bv === null) return -1;
    return (av - bv) * sort.direction || a.name.localeCompare(b.name);
  }), [filtered, rows, sort, bloodPercent]);
  const changeRow = (id: string, patch: Partial<Selection>) => setRows(previous => ({ ...previous, [id]: patchedSelection(previous[id], patch) }));
  const sortBy = (key: string) => setSort(previous => ({ key, direction: previous.key === key ? previous.direction === 1 ? -1 : 1 : key === 'name' ? 1 : -1 }));
  const sortIcon = (key: string) => sort.key === key ? sort.direction === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <ArrowDownUp size={12} />;
  const sortOrder = (key: string) => sort.key !== key ? undefined : sort.direction === 1 ? 'ascending' : 'descending';
  const rowsLabel = `${filtered.length} ${filtered.length === 1 ? 'row' : 'rows'}`;
  return <div className="analysis-view species-table-view">
    <div className="page-header">
      <h1 className="page-heading">Data table</h1>
      <div className="header-actions">
        <button className="btn" onClick={() => { setRows(defaultRows()); setBloodPercent(100); notify('Rows reset.'); }}><RotateCcw size={15} /> Reset rows</button>
      </div>
    </div>
    <div className="panel table-controls">
      <div className="table-filter-row">
        <div className="search-field">
          <Search size={16} />
          <input aria-label="Search all species" placeholder="Search species" value={query} onChange={event => setQuery(event.target.value)} />
          {query && <button className="btn-icon" aria-label="Clear species search" onClick={() => setQuery('')}><X size={14} /></button>}
        </div>
        <div className="segmented" role="group" aria-label="Species kind">
          {(['playable', 'wildlife', 'all'] as const).map(value =>
            <button key={value} aria-pressed={kind === value} className={kind === value ? 'active' : ''} onClick={() => setKind(value)}>
              {value === 'all' ? 'All species' : value === 'playable' ? 'Playable' : 'Wildlife'}
            </button>)}
        </div>
        <span className="table-count muted" aria-live="polite">{sorted.length} species</span>
        <select aria-label="Statistics group" value={group} onChange={event => {
          setGroup(event.target.value);
          const next = TABLE_GROUPS.find(item => item.id === event.target.value);
          if (next && !next.keys.includes(sort.key)) setSort({ key: next.keys[0], direction: -1 });
        }}>
          {TABLE_GROUPS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <button className={`btn ${bulkOpen ? 'active' : ''}`} aria-expanded={bulkOpen} onClick={() => setBulkOpen(open => !open)}>
          <Settings2 size={15} /> Set visible rows
        </button>
      </div>
      {bulkOpen && <div className="bulk-controls">
        {group!=='aging' && <label className="control-field">
          <span>Growth (%)</span>
          <input aria-label="Bulk growth percentage" type="number" min="0" max="100" value={bulkGrowth} onChange={event => setBulkGrowth(Math.max(0, Math.min(100, Number(event.target.value))))} />
        </label>}
        <label className="control-field">
          <span>Condition</span>
          <select value={bulkState} onChange={event => setBulkState(event.target.value as State)}><option>Prime</option><option>Frail</option></select>
        </label>
        <button className="btn btn-primary" disabled={!filtered.length} onClick={() => {
          setRows(previous => {
            const next = { ...previous };
            for (const specimen of filtered) next[specimen.id] = patchedSelection(previous[specimen.id], group==='aging' ? {state:bulkState} : {growth:bulkGrowth, state:bulkState});
            return next;
          });
          notify(`Updated ${rowsLabel}.`);
        }}><Check size={15} /> Apply to {rowsLabel}</button>
        {filtered.some(item => item.kind === 'wildlife') && <p className="muted">Wildlife stay at full growth.</p>}
      </div>}
    </div>
    <div className="panel species-table-capture">
      {group==='survival' && kind!=='wildlife' && <BloodControl percent={bloodPercent} label="Blood remaining for survival table" onChange={setBloodPercent}/>}
      {group==='aging' && <p className="muted">Times start at 100% growth. The game checks age about once per minute. Servers can override these defaults.</p>}
      <div data-history-scroll className="table-wrap">
        <table className="species-data-table">
          <thead><tr>
            <th aria-sort={sortOrder('name')}><button onClick={() => sortBy('name')}>Species {sortIcon('name')}</button></th>
            <th>Condition</th>
            {group!=='aging' && <th>Growth</th>}
            {visibleMetrics.map(metric =>
              <th key={metric.key} aria-sort={sortOrder(metric.key)}>
                <button onClick={() => sortBy(metric.key)}>{statLabel(metric)}{metric.uncertain ? ' *' : ''} {sortIcon(metric.key)}</button>
              </th>)}
          </tr></thead>
          <tbody>{sorted.map(specimen => {
            const selection = rows[specimen.id];
            return <tr key={specimen.id}>
              <th>
                <button className="species-table-name" onClick={() => onSelect(specimen)}>
                  <span className="species-dot" style={{ background: accentOf(specimen) }} />{specimen.name}
                </button>
                {kind === 'all' && <small>{specimen.kind === 'wildlife' ? 'Wildlife' : 'Playable'}</small>}
              </th>
              <td><div className="table-source-controls">
                <select aria-label={`${specimen.name} table condition`} value={selection.state} onChange={event => changeRow(specimen.id, { state: event.target.value as State })}>
                  <option>Prime</option><option>Frail</option>
                </select>
              </div></td>
              {group!=='aging' && <td><div className="table-growth-control">
                {specimen.kind === 'wildlife' ? <strong>{num(selection.growth, 5)}% (fixed)</strong> : <>
                  <label className="growth-number"><GrowthNumber minimum={minimumSampleGrowth(specimen)} growth={selection.growth} label={`${specimen.name} table growth percentage`} onGrowth={growth => changeRow(specimen.id, { growth })} /><span>%</span></label>
                  <input type="range" aria-label={`${specimen.name} table growth`} min={minimumSampleGrowth(specimen)} max="100" step="1" value={selection.growth} onChange={event => changeRow(specimen.id, { growth: Number(event.target.value) })} />
                </>}
              </div></td>}
              {visibleMetrics.map(metric => {
                const value = valueFor(selection, metric.key, bloodPercent);
                return <td key={metric.key} title={statTitle(metric, value)}><strong>{metric.unit==='s'?formatDuration(value):formatMetric(value, metric.key)}</strong></td>;
              })}
            </tr>;
          })}</tbody>
        </table>
      </div>
      {!sorted.length && <div className="empty-text">No species match “{query}”.</div>}
    </div>
    <div className="panel scatter-panel">
      <div className="section-heading">
        <div>
          <h2>Weight and sprint speed</h2>
          {showScatter && <p className="muted">Select a point to open its profile.</p>}
        </div>
        <button className="btn" aria-expanded={showScatter} onClick={() => setShowScatter(open => !open)}>{showScatter ? 'Hide scatter plot' : 'Explore scatter plot'}</button>
      </div>
      {showScatter && <>
        <div className="scatter-controls header-actions">
          <label className="control-field">
            <span>Condition</span>
            <select aria-label="Scatter condition" value={scatterState} onChange={event => setScatterState(event.target.value as State)}><option>Prime</option><option>Frail</option></select>
          </label>
          <label className="checkbox-control" title="Use the growth stage with the highest combined score for weight, bite force and sprint speed.">
            <input type="checkbox" checked={scatterPeak} onChange={event => setScatterPeak(event.target.checked)} /> Use best combined stats
          </label>
          <label className="checkbox-control"><input type="checkbox" checked={scatterLog} onChange={event => setScatterLog(event.target.checked)} /> Log weight scale</label>
          {!scatterPeak && <label className="control-field">
            <span>Growth {scatterGrowth}%</span>
            <input aria-label="Scatter growth" type="range" min="0" max="100" value={scatterGrowth} onChange={event => setScatterGrowth(Number(event.target.value))} />
          </label>}
        </div>
        <ScatterChart items={filtered} state={scatterState} growth={scatterGrowth} atPeak={scatterPeak} log={scatterLog} onSelect={onSelect} />
      </>}
    </div>
  </div>;
}
