import { useId } from 'react';
import './predator.css';

const frame = { viewBox: '0 0 400 1100', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true } as const;
const indices = (n:number) => Array.from({length:n},(_,i)=>i);
const cuts = [
  'M273 192 Q97 418 4 862 Q50 476 273 192Z',
  'M356 241 Q151 488 91 914 Q114 512 356 241Z',
  'M406 371 Q233 560 175 974 Q201 582 406 371Z',
];
const cranium = 'M25 494Q23 466 60 446L153 399L181 369L206 366L225 340L246 348L285 342L311 362L327 386L337 414L334 450L352 486L342 505L318 502L298 522L275 514L234 482L214 490L202 486Q154 544 51 541L34 531Z';

function Fangs({ count, lower=false }: { count:number; lower?:boolean }) {
  return <g fill="#561521" stroke="#fd675e" strokeWidth="1.15" strokeLinejoin="round">
    {indices(count).map(i=>{
      const p=i/(count-1);
      const x=(lower?83:43)+(lower?129:156)*p;
      const y=lower ? 548+7*Math.sin(p*3.7)-6*p : 534+6*Math.sin(p*4)-32*p*p;
      const length=(lower?24:32)*(1+.23*Math.sin(i*2.1))*(.84+.31*Math.sin(Math.PI*p));
      return <path key={i} transform={`translate(${x} ${y}) scale(1 ${lower?-1:1})`}
        d={`M-3 0 Q-3 ${length*.6} 10 ${length} Q6 ${length*.6} 7 0Z`}/>;
    })}
  </g>;
}

export function Predator(){
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const ref=(key:string)=>`url(#${id}-${key})`;
  return <>
    <svg {...frame} className="scene-wing wing-left">
      <defs>
        <linearGradient id={id+'-skin'} x2=".9" y2=".95">
          <stop stopColor="#88313a"/><stop offset=".18" stopColor="#491827"/>
          <stop offset=".52" stopColor="#24111c"/><stop offset="1" stopColor="#0d0a11"/>
        </linearGradient>
        <pattern id={id+'-scales'} width="90" height="76" patternUnits="userSpaceOnUse" patternTransform="rotate(17)">
          {[-1,0,1].map(row=>[-1,0,1,2,3].map(i=>
            <g key={row+'-'+i} transform={`translate(${30*i+row*14} ${38*row}) rotate(${(i*23+row*9)%17-6})`}>
              <path d="M-12 -8 Q-10 -17 -2 -19Q12 -18 13 -7 L12 8Q8 15 0 17Q-12 13 -13 4Z" fill={ref('skin')} stroke="#12090e" strokeWidth="2"/>
              <path d="M-10 -6Q-4 -20 5 -15M-6 -3L0 -8" stroke="#f85463" opacity=".35" fill="none"/>
            </g>
          ))}
        </pattern>
        <radialGradient id={id+'-red'}>
          <stop stopColor="#ff1a28" stopOpacity=".55"/><stop offset="1" stopColor="#820914" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={id+'-blood'} x2="0" y2="1">
          <stop stopColor="#ae1928"/><stop offset=".44" stopColor="#ff9676"/><stop offset=".67" stopColor="#fe3035"/><stop offset="1" stopColor="#900314"/>
        </linearGradient>
      </defs>
      <path d="M-15 -15H420V1120H-15Z" fill={ref('scales')} opacity=".51"/>
      <ellipse className="alert-heart" fill={ref('red')} cx="184" cy="552" rx="296" ry="469"/>
      {cuts.map((d,i)=><g key={d}>
        <path d={d} stroke="#14090d" strokeWidth="12" fill="#12080c" opacity=".87"/>
        <path d={d} stroke="#d92130" strokeWidth="2" fill="#08070a"/>
        <path d={d} className="alert-rake" style={{animationDelay:(i*.13-1.5)+'s'}} pathLength="1"
          fill="none" stroke={ref('blood')} strokeWidth="3.8"/>
      </g>)}
      {indices(32).map(i=><g key={i} transform={`translate(${(i*113)%393} ${992-(i*41)%632}) rotate(26)`}>
        <path d="M0 0l-2 -14L1 -20Z" fill="#ff6060" className="alert-cinder" style={{animationDelay:-i*.73+'s'}}/>
      </g>)}
    </svg>
    <svg {...frame} className="scene-wing wing-right">
      <defs>
        <linearGradient id={id+'-bone'} x2="0" y2="1">
          <stop stopColor="#c53439"/><stop offset=".21" stopColor="#67131f"/><stop offset=".74" stopColor="#260b16"/><stop offset="1" stopColor="#9b2732"/>
        </linearGradient>
        <radialGradient id={id+'-glare'}>
          <stop stopColor="#f03b35" stopOpacity=".39"/><stop offset="1" stopColor="#c51424" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="235" cy="536" rx="335" ry="512" fill={ref('glare')} className="alert-heart"/>
      <g fill="none" stroke="#d14355">
        <circle cx="223" cy="511" r="280" opacity=".3"/>
        <circle cx="223" cy="511" r="267" opacity=".3" strokeDasharray="1 7" strokeWidth="7"/>
        <circle cx="223" cy="511" r="249" opacity=".6" strokeDasharray="30 42 117 44" className="alert-orbit"/>
        <path d="M223 122V294M223 767V954M176 278H268M176 757H268" opacity=".4" strokeDasharray="6 5"/>
      </g>
      <g className="alert-skull" stroke="#f26466" strokeLinejoin="round" strokeWidth="1.7">
        <g transform="rotate(-6 305 513)">
          <g className="alert-jaw">
            <Fangs count={12} lower/>
            <path fill={ref('bone')} d="M63 549Q172 562 243 524L267 492L295 507L326 500L339 525Q268 575 219 575Q151 597 85 588L66 577Z"/>
            <path fill="#120916" d="M224 550Q254 521 291 526L258 545L214 566Z"/>
            <path fill="none" d="M73 564Q145 584 209 556M90 582Q152 584 216 565L268 555L309 524M266 508L278 514"/>
          </g>
          <Fangs count={15}/>
          <path fill={ref('bone')} d={cranium}/>
          <g fill="#120910">
            <path d="M47 482Q56 457 92 457Q95 478 66 485Z"/>
            <path d="M102 462Q124 426 181 415L195 450L157 484Q131 503 98 499Z"/>
            <path d="M208 381Q233 355 254 382Q278 414 228 460L219 419Z"/>
            <path d="M268 374L297 372L311 410L300 435L277 425Z"/>
            <path d="M263 450L312 454L322 482L296 497L280 469Z"/>
          </g>
          <path d="M31 493L51 497L86 485L94 451L149 411L187 392L199 399L205 460L191 483L152 497L147 517M196 379L202 406L222 457L237 468L267 449L266 393L252 362L282 358L312 383L323 420L309 449L336 482M48 525L121 516L135 505M252 472L290 505" strokeWidth="1.3" fill="none"/>
          {indices(21).map(i=><path key={i} d={`M${54+i*6} ${524-i*i*.062}l7 -9`} strokeWidth=".95" opacity=".71"/>)}
          <path d="M226 391Q238 378 250 393Q241 407 226 391Z" fill="#ff5139" className="alert-heart"/>
          <ellipse cx="238" cy="392" rx="2" ry="7" fill="#11070e" stroke="none"/>
        </g>
      </g>
      <path d="M-12 887H64L80 880L94 892L109 859L115 933L132 811L148 920L161 879L195 887H245L259 873L269 893L281 881L311 887H450"
        className="alert-trace" fill="none" stroke="#ff5258" strokeWidth="2.5" pathLength="1"/>
    </svg>
  </>;
}
