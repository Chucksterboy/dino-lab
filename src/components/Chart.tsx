import { useId, useState } from 'react';
import { getPeakSample, getSample, getSeries, metricByKey } from '../data';
import type { Species, State } from '../data';
import { moves, speciesMoves } from '../data/attack-guide';
import { FRACTURE_BITE_MULTIPLIER, isActiveMechanic, mechanicDamage } from '../lib/calculations';
import { num } from '../lib/ui';

const sanctuaryStyles = {
 sting: { label: 'Leave sanctuary · first sting', color: 'var(--chart-sting, #ffc773)' },
 swarm: { label: 'Full swarm', color: 'var(--chart-swarm, #ff928c)' },
};

export function GrowthChart({specimen,metric='weight',growth=75,state='Prime',log=false,onGrowth,compact=false,showOther=true,showMechanics=true,showPeak=true,fractured=false}:{specimen:Species,metric?:string,growth?:number,state?:State,log?:boolean,onGrowth?:(n:number)=>void,compact?:boolean,showOther?:boolean,showMechanics?:boolean,showPeak?:boolean,fractured?:boolean}){
 const id=useId().replaceAll(':','');
 const [hover,setHover]=useState<number|null>(null);
 const [hiddenMechanics,setHiddenMechanics]=useState<string[]>([]);
 const otherState:State=state==='Prime'?'Frail':'Prime';
 type CurvePoint={growth:number,value:number|null};
 const showFracture=fractured&&metric==='bite'&&specimen.kind==='playable';
 const adjusted=(value:number|null)=>showFracture&&value!==null?value*FRACTURE_BITE_MULTIPLIER:value;
 const readSeries=(variant:State):CurvePoint[] => {
  const curve=getSeries(specimen,metric,variant).map(point=>({growth:point.growth,value:adjusted(point.value)}));
  if(metric==='weight') {
   for(const marker of specimen.sanctuary?.[variant]??[]) {
    const i=curve.findIndex(point=>point.growth>=marker.growth);
    if(i<1) continue;
    const start=curve[i-1], end=curve[i];
    if(marker.growth-start.growth>1e-8&&end.growth-marker.growth>1e-8&&
       start.value!==null&&end.value!==null&&start.value<marker.weightKg&&marker.weightKg<=end.value) {
     curve.splice(i,0,{growth:marker.growth,value:marker.weightKg});
    }
   }
  }
  return curve;
 };
 const series=readSeries(state);
 const otherSeries=showOther?readSeries(otherState):[];
 const valid=(value:number|null|undefined):value is number => value!=null&&Number.isFinite(value)&&(!log||value>0);
 const points=series.filter((point):point is CurvePoint&{value:number}=>valid(point.value));
 if(!points.length) return <div className="chart-empty">{log?'No positive':'No'} {metricByKey[metric]?.label.toLowerCase()??metric} curve available{log?' on a log scale':''}.</div>;
 const W=760,H=compact?140:210,L=53,R=18,T=25,B=30;
 const minG=Math.min(...series.map(point=>point.growth)),maxG=Math.max(...series.map(point=>point.growth));
 const matchingMechanics=specimen.mechanics.filter(mechanic=>isActiveMechanic(mechanic)&&mechanic.chart===metric&&mechanic.value!=null&&Number.isFinite(mechanic.value)&&mechanic.minGrowth<=maxG).map(mechanic=>{
  const key=mechanic.raw['Balance row'];
  const attack=speciesMoves[specimen.id]?.[key]??moves[key];
  return attack ? {...mechanic,name:attack.name,description:attack.summary} : mechanic;
 });
 const ownSample=getSample(specimen,growth,state);
 const ownStat=adjusted(ownSample?.values[metric]??null);
 const mechanicCurves=showMechanics?matchingMechanics.filter(mechanic=>!hiddenMechanics.includes(mechanic.id)&&growth>=mechanic.minGrowth).map(mechanic=>({
  mechanic,
  points:mechanic.mode==='threshold'
   ? [{growth:minG,value:ownStat==null?null:ownStat*mechanic.value!},{growth:maxG,value:ownStat==null?null:ownStat*mechanic.value!}]
   : series.map(point=>({growth:point.growth,value:point.growth<mechanic.minGrowth?null:mechanicDamage(point.value,mechanic)})),
 })):[];
 const transform=(value:number)=>log?Math.log10(value):value;
 const scaleValues=[...series,...otherSeries,...mechanicCurves.flatMap(curve=>curve.points)].flatMap(point=>valid(point.value)?[transform(point.value)]:[]);
 const minimum=Math.min(...scaleValues),maximum=Math.max(...scaleValues);
 const low=log?minimum:Math.min(0,minimum);
 const span=Math.max(maximum-low,log ? .2 : 1);
 const hi=low+span*1.16;
 const x=(value:number)=>maxG===minG?L+(W-L-R)/2:L+(value-minG)/(maxG-minG)*(W-L-R);
 const y=(value:number)=>T+(1-(transform(value)-low)/(hi-low))*(H-T-B);
 const path=(values:CurvePoint[])=>{
  let drawing=false;
  return values.map(point=>{
   if(!valid(point.value)){drawing=false;return '';}
   const command=drawing?'L':'M';drawing=true;
   return `${command}${x(point.growth).toFixed(2)},${y(point.value).toFixed(2)}`;
  }).join(' ');
 };
 const d=path(series);
 // Close each continuous segment separately, so missing/zero log samples
 // stay gaps instead of being filled with invented data.
 const segments:CurvePoint[][]=[];
 for(const point of series){if(valid(point.value)){if(!segments.length||!segments.at(-1)!.length)segments.push([]);segments.at(-1)!.push(point);}else if(segments.at(-1)?.length)segments.push([]);}
 const area=segments.filter(segment=>segment.length).map(segment=>path(segment)+` L${x(segment.at(-1)!.growth)},${H-B} L${x(segment[0].growth)},${H-B} Z`).join(' ');
 const sanctuary=(specimen.sanctuary?.[state]??[]).filter(marker=>marker.growth>=minG&&marker.growth<=maxG);
 function pointerGrowth(event: React.MouseEvent<SVGSVGElement>) {
  const matrix=event.currentTarget.getScreenCTM();
  if(!matrix) return null;
  const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  if(local.x<L-.5||local.x>W-R+.5||local.y<T||local.y>H-B) return null;
  return minG+Math.max(0,Math.min(1,(local.x-L)/(W-L-R)))*(maxG-minG);
 }
 function valueOnCurve(at:number) {
  const i=series.findIndex(point=>point.growth>=at);
  if(i<0) return null;
  const end=series[i];
  if(!valid(end.value)) return null;
  if(i===0||end.growth===at) return end.value;
  const start=series[i-1];
  if(!valid(start.value)) return null;
  const fraction=(at-start.growth)/(end.growth-start.growth);
  const value=transform(start.value)+fraction*(transform(end.value)-transform(start.value));
  return log?10**value:value;
 }
 const selectedGrowth=hover??ownSample?.growth??growth;
 const selectedValue=hover===null?ownStat:valueOnCurve(hover);
 const peak=showPeak&&specimen.kind==='playable'?getSample(specimen,100,state):undefined;
 const peakExplanation='Adulthood starts at 75%. Prime stats are fully developed at 100%, before aging.';
 const axisLabel=(value:number)=>value!==0&&Math.abs(value)<.01?value.toExponential(1):num(value,Math.abs(value)<1?3:Math.abs(value)<10?1:0);
 return <div className="growth-chart">
  <div className="chart-live"><span className="dot lime"/>{num(hover===null?selectedGrowth:Math.round(hover*100)/100,hover===null?5:2)}% growth<strong title={`${num(selectedValue,12)} ${metricByKey[metric]?.unit??''}${showFracture?' after head fracture':''}`.trimEnd()}>{num(selectedValue,metric==='weight'&&hover===null?0:2)} <small>{metricByKey[metric]?.unit}</small></strong></div>
  <div className="chart-legend">
   <span className="chart-legend-item"><i style={{backgroundColor:'var(--theme-accent, #b8ee75)'}}/>{state}</span>
   {showOther&&otherSeries.some(point=>valid(point.value))&&<span className="chart-legend-item"><i style={{backgroundColor:'var(--chart-alternate, #79ded0)'}}/>{otherState}</span>}
   {peak&&<span className="chart-legend-item" title={peakExplanation}><i style={{backgroundColor:'var(--chart-peak, #edc77b)'}}/>{state==='Prime'?'Full Prime':'Full growth'} {num(peak.growth)}%</span>}
   {sanctuary.map(marker=>{
    const {label,color}=sanctuaryStyles[marker.kind];
    return <span className="chart-legend-item" key={marker.kind}><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path fill={color} d={marker.kind==='sting'?'M5 0 10 5 5 10 0 5Z':'M1 1H9V9H1Z'}/></svg>{label} {num(marker.growth,2)}% · {num(marker.weightKg)} kg</span>;
   })}
   {specimen.sanctuary?.[state].length===0&&<span className="chart-legend-item">Unaffected by sanctuary bees</span>}
  </div>
  <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${specimen.name} ${metricByKey[metric]?.label??metric} by growth${log?', logarithmic scale':''}`}
   onPointerMove={event=>setHover(pointerGrowth(event))} onPointerLeave={()=>setHover(null)} onPointerCancel={()=>setHover(null)}
   onClick={event=>{const at=pointerGrowth(event);const sample=at===null?undefined:getSample(specimen,at,state);if(sample) onGrowth?.(sample.growth);}}>
   <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--theme-accent, #b8ee75)" stopOpacity=".21"/><stop offset="100%" stopColor="var(--theme-accent, #b8ee75)" stopOpacity="0"/></linearGradient>
    <clipPath id={`${id}-plot`}><rect x={L} y={T} width={W-L-R} height={H-T-B}/></clipPath>
   </defs>
   {[0,.25,.5,.75,1].map(fraction=><g key={fraction}><line className="chart-gridline" x1={L} x2={W-R} y1={T+fraction*(H-T-B)} y2={T+fraction*(H-T-B)}/><text x={L-10} y={T+fraction*(H-T-B)+4} textAnchor="end">{axisLabel(log?10**(hi-fraction*(hi-low)):hi-fraction*(hi-low))}</text></g>)}
   {[minG,50,75,maxG].filter((value,index,all)=>value>=minG&&value<=maxG&&all.indexOf(value)===index).map(value=><text key={value} x={x(value)} y={H-7} textAnchor="middle">{num(value)}%</text>)}
   <g clipPath={`url(#${id}-plot)`}>
    {mechanicCurves.filter(curve=>curve.mechanic.mode==='threshold'&&valid(curve.points[0]?.value)).sort((a,b)=>b.points[0].value!-a.points[0].value!).map(({mechanic,points:curve})=>{
     const boundary=curve[0].value!;const top=y(boundary),bottom=log?H-B:y(0);
     return <g key={`${mechanic.id}-band`}><rect x={L} y={Math.min(top,bottom)} width={W-L-R} height={Math.abs(bottom-top)} fill={mechanic.color} opacity=".1"/><text x={W-R-6} y={top-5} textAnchor="end" fill={mechanic.color}>{`${mechanic.name} ≤ ${num(boundary,metric==='weight'?0:2)} ${metricByKey[metric]?.unit??''}`}</text></g>;
    })}
    <path d={area} fill={`url(#${id})`}/>
    {showOther&&<path d={path(otherSeries)} fill="none" stroke="var(--chart-alternate, #79ded0)" strokeWidth="1.6" strokeDasharray="5 5" opacity=".6" strokeLinejoin="round"><title>{`${otherState} ${metricByKey[metric]?.label??metric}`}</title></path>}
    {mechanicCurves.map(({mechanic,points:curve})=><path className="mechanic-line" key={mechanic.id} d={path(curve)} fill="none" stroke={mechanic.color} strokeWidth="1.4" strokeDasharray={mechanic.mode==='threshold'?'4 6':undefined} opacity=".72" strokeLinejoin="round"><title>{`${mechanic.name}: ${mechanic.mode==='threshold'?`target ${metricByKey[metric]?.label??metric} ≤ your selected stat (${num(ownStat,6)}) × ${num(mechanic.value,6)} = ${num(curve[0]?.value,6)}`:mechanic.mode==='multiplier'?`${num(mechanic.value,6)} × ${metricByKey[metric]?.label??metric}`:num(mechanic.value)}. ${mechanic.description}`}</title></path>)}
    <path d={d} fill="none" stroke="var(--theme-accent, #b8ee75)" strokeWidth="2.5" strokeLinejoin="round"/>
   </g>
   {peak&&peak.growth>=minG&&peak.growth<=maxG&&<g><line x1={x(peak.growth)} x2={x(peak.growth)} y1={T} y2={H-B} stroke="var(--chart-peak, #edc77b)" strokeDasharray="2 5" opacity=".55"/><path d={`M${x(peak.growth)-4},${T-6} L${x(peak.growth)+4},${T-6} L${x(peak.growth)},${T-1} Z`} fill="var(--chart-peak, #edc77b)"/><title>{peakExplanation}</title></g>}
   {sanctuary.map(marker=>{
    const {label,color}=sanctuaryStyles[marker.kind];
    const first=marker.kind==='sting';
    return <g key={marker.kind} transform={`translate(${x(marker.growth)} 0)`}><title>{`${label} at ${num(marker.growth,2)}% growth · ${num(marker.weightKg)} kg`}</title>
     <line x1="0" x2="0" y1={T} y2={H-B} stroke={color} strokeDasharray={first?'5 4':'2 3'} opacity=".8"/>
     {first?<path d={`M0 ${T-10} l4 4 -4 4 -4 -4 Z`} fill={color}/>:<rect x="-3.5" y={H-B+1} width="7" height="7" fill={color}/>}
    </g>;
   })}
   {(hover!=null||valid(selectedValue))&&<g className="chart-crosshair" pointerEvents="none"><line x1={x(selectedGrowth)} x2={x(selectedGrowth)} y1={T} y2={H-B} stroke="var(--theme-muted, #a8b6ad)" strokeDasharray="3 5" opacity=".65"/>{valid(selectedValue)&&<circle cx={x(selectedGrowth)} cy={y(selectedValue)} r="5" fill="var(--theme-accent, #b8ee75)" stroke="var(--theme-panel, #17201b)" strokeWidth="3"/>}</g>}
  </svg>
  {showMechanics&&matchingMechanics.length>0&&!compact&&<div className="chart-mechanic-toggles" aria-label="Visible mechanic curves">{matchingMechanics.map(mechanic=><button type="button" key={mechanic.id} className={`chart-mechanic-toggle ${hiddenMechanics.includes(mechanic.id)||growth<mechanic.minGrowth?'is-muted':''}`} aria-pressed={!hiddenMechanics.includes(mechanic.id)&&growth>=mechanic.minGrowth} disabled={growth<mechanic.minGrowth} title={mechanic.description} onClick={()=>setHiddenMechanics(previous=>previous.includes(mechanic.id)?previous.filter(value=>value!==mechanic.id):[...previous,mechanic.id])}><i style={{backgroundColor:mechanic.color}}/>{mechanic.name}{growth<mechanic.minGrowth?` · from ${num(mechanic.minGrowth)}%`:''}</button>)}</div>}
  {log&&series.some(point=>point.value!=null&&point.value<=0)&&<div className="chart-scale-note">Log scale only shows positive values.</div>}
 </div>;
}

export function ScatterChart({items,state='Prime',growth=75,onSelect,atPeak=false,log=false}:{items:Species[],state?:State,growth?:number,onSelect?:(s:Species)=>void,atPeak?:boolean,log?:boolean}){
 const [hover,setHover]=useState<string|null>(null);
 const data=items.flatMap(s=>{
  const sample=atPeak?getPeakSample(s,state):getSample(s,growth,state);
  if(!sample)return [];
  const {weight,speed}=sample.values;
  if(weight==null||speed==null||!Number.isFinite(weight)||!Number.isFinite(speed)||(log&&weight<=0))return [];
  return [{s,p:{growth:sample.growth,weight,speed}}];
 });
 if(!data.length)return <div className="chart-empty">No matching species have both weight and speed data.</div>;
 const transform=(n:number)=>log?Math.log10(n):n;
 const low=log?Math.floor(Math.min(...data.map(({p})=>transform(p.weight)))):0;
 const high=Math.max(low+1,...data.map(({p})=>transform(p.weight)));
 const maxS=Math.max(1,...data.map(({p})=>p.speed))*1.1;
 const x=(weight:number)=>65+(transform(weight)-low)/(high-low)*855;
 const y=(speed:number)=>290-speed/maxS*270;
 return <div className="scatter">
  {data.length<items.length&&<p className="muted">{data.length} of {items.length} species have both weight and speed data.</p>}
  <svg viewBox="0 0 950 340" role="img" aria-label={`Speed versus weight scatter plot, ${state}, ${atPeak?'at each species’ peak':`${growth}% growth`}${log?', logarithmic weight scale':''}`} onMouseLeave={()=>setHover(null)}>
  {[0,.25,.5,.75,1].map(k=><g key={k}><line x1="65" x2="920" y1={20+k*270} y2={20+k*270} className="chart-gridline"/><text x="52" y={24+k*270} textAnchor="end">{num(maxS*(1-k),0)}</text><text x={65+k*855} y="310" textAnchor="middle">{num(log?10**(low+k*(high-low)):low+k*(high-low),log?2:0)}</text></g>)}
  {data.map(({s,p})=><g key={s.id} tabIndex={0} role="button" aria-label={`Open ${s.name}, ${num(p.growth,5)}% growth, ${num(p.weight)} kg, ${num(p.speed)} km/h`} onClick={()=>onSelect?.(s)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect?.(s);}}} onFocus={()=>setHover(s.id)} onBlur={()=>setHover(null)} onMouseEnter={()=>setHover(s.id)}><circle cx={x(p.weight)} cy={y(p.speed)} r={hover===s.id?9:6} fill={hover===s.id?'var(--theme-accent, #b8ee75)':'var(--chart-alternate, #7ed6c6)'} opacity=".85"/><title>{`${s.name}: ${num(p.weight)} kg · ${num(p.speed)} km/h · ${num(p.growth,5)}% · ${state}`}</title>{hover===s.id&&<text x={Math.max(180,Math.min(910,x(p.weight)))} y={Math.max(15,y(p.speed)-15)} textAnchor="end" fill="var(--theme-ink, #f4f8f1)">{s.name} · {num(p.growth,5)}%</text>}</g>)}
  <text x="480" y="338" textAnchor="middle">Weight (kg{log?', log scale':''})</text><text transform="translate(14 170) rotate(-90)" textAnchor="middle">Speed (km/h)</text>
 </svg></div>;
}
