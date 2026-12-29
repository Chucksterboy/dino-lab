import { useId } from 'react';
import './archive.css';

const wing = { viewBox: '0 0 400 1100', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true };
const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
const series = (n: number, part: (i: number) => string) => steps(n).map(part).join(' ');
const point = (r: number, a: number) => (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2);
const sides = [1, -1];
const cut = 'M38 427 89 287 223 221 313 276 361 452 313 664 226 792 80 728 18 553Z';
const resinEdges = 'M18 553 68 531 38 427 135 315 89 287M135 315 223 221 261 312 313 276M261 312 322 470 361 452M322 470 294 619 313 664 240 685 226 792 168 708 80 728 115 647 68 531M294 619 240 685 168 708 115 647';
const flash = 'M0 -21 2 -2 15 0 2 2 0 21 -2 2 -15 0 -2 -2Z';
const wingVeins = series(13, i => `M${12 + 6*i} ${-8 - i*1.9}l${6 + i*.4} ${9 + Math.min(i,12-i)*1.2}`);
function Dragonfly() {
  return <g transform="translate(192 462) rotate(-29) scale(1.18)" fill="#351504" stroke="#401702" strokeWidth="1.6">
    {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
      <ellipse cx="5" cy="-17" rx="5" ry="7"/>
      <path d="M5 -6 19 -19 17 -30 M6 3 25 11 34 2M6 13 19 34 31 37M3 -22Q6 -32 13 -33" fill="none"/>
      {[false, true].map(lower => <g key={Number(lower)} transform={lower?'translate(0 11) rotate(33) scale(.94 1.1)':undefined}>
        <path d="M3 -3 Q26 -19 78 -33 Q116 -40 93 -20 Q76 -5 50 -5 L7 1Z" fill="#d38e29" fillOpacity=".45"/>
        <path d="M5 -2 90 -30 70 -16 37 -11 24 -5 M17 -5 56 -10 97 -29" fill="none" strokeWidth=".9"/>
        <path d={wingVeins} strokeWidth=".68" opacity=".74"/>
        <path d="M78 -32 89 -33 84 -29 78 -28Z"/>
      </g>)}
    </g>)}
    <ellipse rx="8.8" ry="15"/>
    <path d="M-5 10Q-4 61 -2 95L1 104 4 92 5 10Z"/>
    <path d="M-5 -7Q-8 2 -4 9 M-6 -21l2 -1 M5 -5 4 6" stroke="#e09c37"/>
    <path d={series(10,i=>`M-4 ${17+i*8}h8`)} stroke="#bf6c16"/>
  </g>;
}

function Honey({ id }: { id: string }) {
  return <defs>
    <radialGradient id={id+'core'} cx=".52" cy=".45" r=".57">
      <stop stopColor="#ffe486"/><stop offset=".24" stopColor="#eda62d"/>
      <stop offset=".6" stopColor="#c45a08"/><stop offset=".82" stopColor="#672408"/>
      <stop offset="1" stopColor="#371801"/>
    </radialGradient>
    <linearGradient id={id+'edge'} x1="0" y1="1" x2=".78" y2="0">
      <stop stopColor="#421707"/><stop offset=".36" stopColor="#ca5508"/>
      <stop offset=".63" stopColor="#ffb436"/><stop offset=".86" stopColor="#fff0ad"/>
      <stop offset="1" stopColor="#f68405"/>
    </linearGradient>
    <linearGradient id={id+'ray'}>
      <stop stopColor="#fff8ba" stopOpacity="0"/><stop offset=".85" stopColor="#ffe983" stopOpacity=".33"/>
      <stop offset="1" stopColor="#ffffd0" stopOpacity="0"/>
    </linearGradient>
    <radialGradient id={id+'halo'}>
      <stop stopColor="#ee7708" stopOpacity=".5"/><stop offset="1" stopColor="#da760e" stopOpacity="0"/>
    </radialGradient>
  </defs>;
}

const needles = series(25,i=>`M${i*6} 0 l${29 - i*.6} ${(i%2?1:-1)*(11+Math.sin(i/8)*24)}`);
export function Amber() {
  const prefix = 'resin'+useId().replace(/[^a-z0-9]/gi,'');
  const ref = (name:string) => `url(#${prefix+name})`;
  return <>
    <svg className="scene-wing wing-left" {...wing}>
      <Honey id={prefix}/>
      <clipPath id={prefix+'cut'}><path d={cut}/></clipPath>
      <ellipse cx="180" cy="505" rx="311" ry="454" fill={ref('halo')}/>
      <g opacity=".58" fill={ref('edge')} stroke="#edaf39" strokeWidth=".8">
        <path d="M109 237 153 138 220 162 168 216 131 227Z M51 605 157 879 87 839 16 726Z M279 805 337 670 360 779 312 840Z"/>
        <path d="M109 237 163 191 153 138M163 191 168 216 M16 726 97 783 157 879 M312 840 331 763 337 670"/>
      </g>
      <path d={cut} fill={ref('core')} stroke={ref('edge')} strokeWidth="3"/>
      <g clipPath={ref('cut')}>
        <path d="M38 427 135 315 223 221 89 287Z M313 276 261 312 322 470 361 452Z M80 728 226 792 168 708 115 647Z M313 664 240 685 294 619Z" fill={ref('edge')} opacity=".58"/>
        <path d="M18 553 68 531 115 647 80 728Z M226 792 240 685 313 664Z M313 276 361 452 322 470Z" fill="#370d01" opacity=".69"/>
        <g fill="none" stroke={ref('edge')}>
          <path d={resinEdges} strokeWidth="2.3"/>
          <path d="M23 471 109 349 201 298 230 250 262 317 M239 272 236 328 316 460 299 524 320 577 290 613 278 603 266 639 231 681 M73 535 49 565 107 708 115 680 162 696" />
          <path d="M30 568Q165 773 285 582T332 343M34 426Q154 266 259 335T323 599" strokeWidth="10" opacity=".21"/>
        </g>
        {steps(44).map(i=><circle key={i} cx={55+(i*43.82)%256} cy={298+(i*117.63)%440} r={1+(i%8===0?6:i%3)} fill="#a6460c" fillOpacity=".32" stroke="#ffe193" opacity=".62"/>)}
        <Dragonfly/>
        <g transform="skewX(-19)">
          <rect className="archive-gleam" x="0" y="190" width="128" height="640" fill={ref('ray')}/>
        </g>
        <path className="archive-seam" d={resinEdges} stroke="#fff2af" strokeWidth="3" fill="none" pathLength="100"/>
      </g>
      {[[135,315],[320,474],[89,287],[113,648],[227,792]].map(([x,y],i)=><g key={x} transform={`translate(${x} ${y})`}>
        <path className="archive-flare" style={{animationDelay:-i*1.7+'s'}} fill="#fff0a5" d={flash}/>
      </g>)}
    </svg>
    <svg className="scene-wing wing-right" {...wing}>
      <Honey id={prefix+'r'}/>
      <ellipse cx="212" cy="509" rx="235" ry="470" fill={ref('rhalo')}/>
      <path d="M401 51 Q245 296 262 451 T228 786 Q263 1015 401 1100" fill="#211207" opacity=".72"/>
      <g stroke={ref('redge')} fill="none">
        {steps(14).map(i=><path key={i} transform={`translate(${i*13.1} ${-i*17.6})`} opacity={.13+i%3*.11}
          d="M370 101Q206 259 274 481L254 553Q221 702 255 813L251 858Q231 920 361 1119"/>)}
      </g>
      <g transform="translate(364 199) rotate(148)" stroke="#ab722d">
        <path d="M0 0Q130 -8 280 21" strokeWidth="5" fill="none"/>
        {[0,1,2,3,4].map(i=><path key={i} transform={`translate(${40+i*40} ${i*3}) rotate(${(i%2?-46:53)+i*3}) scale(${.85-i*.066})`} d={'M0 0H160 '+needles} strokeWidth="2.1" opacity=".77"/>)}
      </g>
      <path d="M390 290 Q361 390 273 429 C249 440 207 394 163 410 Q120 434 145 506 Q160 546 161 596 C179 517 199 481 228 466Q379 468 405 356Z" fill={ref('rcore')} stroke={ref('redge')} strokeWidth="2"/>
      <path d="M164 554 C154 513 128 459 161 430 M190 420 Q243 451 270 439Q335 426 361 387" stroke="#ffdc8c" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <g transform="translate(161 568)">
        <g className="archive-sap">
          <path d="M0 -16C-2 22 -28 32 -26 57C-21 90 20 86 26 58C28 32 4 19 0 -16Z" fill={ref('rcore')} stroke={ref('redge')} strokeWidth="2"/>
          <path d="M-17 59Q-22 50 -9 30 M11 68l4 -6" fill="none" stroke="#fff1b8" strokeWidth="3.5" strokeLinecap="round"/>
        </g>
      </g>
      <g transform="translate(161 850)" stroke={ref('redge')}>
        <ellipse rx="190" ry="42" fill={ref('rhalo')} opacity=".34"/>
        {[0,1].map(i=><ellipse key={i} className="archive-ripple" style={{animationDelay:i*.24+'s'}} rx="154" ry="28" strokeWidth="2" fill="none"/>)}
      </g>
    </svg>
  </>;
}

// Successive chambers in a logarithmic spiral, with fine etched ridges.
const shellPoint = (a: number, ratio = 1) => point(131 * ratio * Math.exp(-a*.205), .92 - a);
const spiral = 'M'+series(335,i=>shellPoint(.05*i));
const ridges = series(112,i=>{
  const a = i*.081;
  return `M${shellPoint(a)} Q${shellPoint(a+.24,.75)} ${shellPoint(a-.05,.565)}`;
});
const chambers = series(34,i=>{
  const a=i*.276;
  return `M${shellPoint(a)} Q${shellPoint(a+.19,.83)} ${shellPoint(a+.08,.56)}T${shellPoint(a,.28)}`;
});
const frond = [1,-1].map(s=>series(20,i=>{
  const root=13+i*9, tip=root+33-i*.83, width=s*(12+25*Math.sin(.7+i*.119));
  return `M${root} 0 Q${root+6} ${width} ${tip} ${width} Q${root+11} ${width*.55} ${root+7} 0Z`;
})).join(' ');
const feather = series(95,i=>{
  const y=i*3.5;
  const x=y*.00085*y, w= Math.sin((i+1)*.0327)**.57;
  const k = 55*w + 12*Math.sin(i*.38);
  return `M${x} ${-y}l${w*62} ${-k} M${x} ${-y}l${-w*43} ${-k*.81}`;
});
const tracks = [[80,885,8],[190,806,12],[170,676,8],[276,599,7],[215,471,-25],[254,356,-19],[149,277,-33],[166,146,-26]];
export function Journal() {
  const id='ink'+useId().replace(/[^a-z0-9]/gi,'');
  return <>
    <svg className="scene-wing wing-left" {...wing}>
      <defs>
        <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <path d="M0 0V7 M4 0V4" stroke="#784526" strokeWidth=".9"/>
        </pattern>
      </defs>
      <g stroke="#734427" fill="none" opacity=".72" strokeLinecap="round">
        <path d="M41 212H206L287 259H366M50 190V229 M126 204v16 M191 190v39 M177 656H390M225 695L253 620H341"
          strokeDasharray="21 4 3 4" opacity=".72"/>
        <path d={series(29,i=>`M${50+i*5} 212v${i%5?6:12}`)} />
        <g transform="translate(193 435) rotate(-15) scale(1.18)">
          <circle r="131" strokeDasharray="12 5 2 5" opacity=".5"/>
          <path d="M-137 0H136M0 -141V151" strokeDasharray="3 5" opacity=".55"/>
          <path d={spiral+'Z'} fill="#aa6e2d" fillOpacity=".24" fillRule="evenodd" strokeWidth="2.3"/>
          <path d={spiral+'Z'} fill={`url(#${id})`} fillRule="evenodd" opacity=".57"/>
          <path d={ridges} opacity=".62" strokeWidth=".95"/>
          <path d={chambers} strokeWidth="1.55"/>
          <path d={spiral} transform="translate(-1.8 2)" strokeWidth=".62"/>
          <path className="archive-trace" d={spiral} pathLength="100" stroke="#53250c" strokeWidth="3"/>
          <path d="M80 104Q32 113 21 37T10 5Q61 15 80 104Z" fill={`url(#${id})`} strokeWidth="2.3"/>
        </g>
      </g>
      <g transform="translate(35 1035)" stroke="#405533" fill="#687647" opacity=".82">
        <g className="archive-fern">
          <path d="M0 0Q142 -201 206 -463" strokeWidth="4" fill="none"/>
          {steps(10).map(i=>{
            const t=.19+.084*i;
            return <path key={i} d={frond} transform={`translate(${284*t-78*t*t} ${-402*t-61*t*t}) rotate(${i%2?-21-i*2.8:-128+i*.5}) scale(${1.05-i*.067})`}/>;
          })}
          <path d={frond} transform="translate(185 -396) rotate(-71) scale(.52)"/>
        </g>
      </g>
    </svg>
    <svg className="scene-wing wing-right" {...wing}>
      <g stroke="#74452a" fill="none" opacity=".52">
        <path d="M63 937Q332 531 113 101M127 1015Q435 496 180 70" strokeDasharray="20 5 3 5"/>
        <path d="M159 341 76 257H22M279 603 353 556V424M142 793H367M239 782v22M302 775v37"/>
        <path d={series(24,i=>`M${185+i*7} 794v${i%5?5:11}`)} />
      </g>
      {tracks.map(([x,y,rotate],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${rotate}) scale(${(i%2?-1:1)*(1-i*.04)} ${1-i*.04})`}>
        <g className="archive-print" style={{animationDelay:i*.85-6+'s'}} stroke="#613217" strokeWidth="1.6" fill="#874717">
          <path d="M-8 23 Q-19 20 -21 8L-39 -17 -44 -39 -29 -24 Q-24 -23 -23 -14L-11 -4 -10 -27Q-13 -39 -7 -43L-3 -65 2 -44 Q9 -36 4 -22L7 -5 20 -21 29 -26 41 -40 38 -20 30 -9 Q30 -3 24 1L13 21Q0 34 -8 23Z" fillOpacity=".54"/>
          <path d="M-5 -37Q-3 -40 1 -37M-9 -18Q-5 -22 4 -19 M-31 -16l7 -4M31 -18l-7 -3M-13 15 Q-3 25 10 16" fill="none"/>
        </g>
      </g>)}
      <g transform="translate(66 1049) rotate(23)" opacity=".76">
        <g className="archive-quill">
          <path d={feather} fill="none" stroke="#563a22" strokeWidth="1.7"/>
          <path d="M-1 54 Q-12 -189 100 -344 Q0 -154 3 54Z" fill="#614422"/>
          <path d={feather} transform="translate(1 -1)" fill="none" stroke="#b76728" strokeWidth=".62"/>
        </g>
      </g>
    </svg>
  </>;
}

// Concentric drafting marks and calibrated outer rings.
const divisions = series(120,i=>`M${point(146,i*Math.PI/60)} L${point(i%5?141:133,i*Math.PI/60)}`);
const calipers = series(56,i=>`M0 ${i*14}h${i%5?8:19}`);
function Dial() {
  return <g fill="none" stroke="currentColor">
    <circle r="164" opacity=".35"/>
    <circle r="126" opacity=".61" strokeDasharray="10 4 1 4"/>
    <path d="M-176 0H176 M0 -174V174" strokeDasharray="20 4 3 4" opacity=".57"/>
    <g className="archive-dial">
      <path d={divisions} strokeWidth="1.6"/>
      <path d="M-130 -75A150 150 0 0 1 0 -150M106 106A150 150 0 0 1 0 150" strokeWidth="4"/>
      <path d="M-7 -152 0 -164 7 -152Z M-7 152 0 164 7 152Z" fill="currentColor"/>
    </g>
  </g>;
}
const jaws = series(14,i=>{
  const size=10+11*Math.sin(.24*i);
  return `M${-133+i*12} ${12-Math.sin(i*.26)*4} q1 ${size*.59} 8 ${size} l1 ${-size}`;
});
const bone = 'M-63 4Q-78 -10 -58 -23Q-49 -34 -35 -19Q-28 -13 17 -14L35 -22Q46 -31 56 -21Q73 -18 62 0Q73 14 54 17Q47 28 30 16Q21 10 -22 13Q-56 28 -63 14Z';
function Bone() {
  return <>
    <path d={bone}/>
    <path d="M-57 6Q-42 -2 -53 -17 M-34 -10 23 -7 42 -15M41 14Q57 8 47 -13 M-28 6 16 3" strokeWidth="1.05" fill="none"/>
  </>;
}

export function Blueprint() {
  const id='cyan'+useId().replace(/[^a-z0-9]/gi,'');
  return <>
    <svg className="scene-wing wing-left" {...wing} color="#64d8ff">
      <g fill="none" stroke="currentColor" opacity=".52">
        <path d="M23 176V945 M42 267H362M42 642H361M319 187V930" strokeDasharray="9 4 2 3"/>
        <path d={calipers} transform="translate(23 176)"/>
        <path d="M42 209H179L227 256M135 615 96 687H44 M55 310H114L202 403H239 M42 865H315"/>
        <circle cx="105" cy="768" r="58"/><circle cx="105" cy="768" r="50"/>
      </g>
      <g transform="translate(198 463)">
        <g opacity=".53"><Dial/></g>
        <g fill="#0b3957" stroke="#7bdfff" strokeWidth="2.2" strokeLinejoin="round" opacity=".91">
          <path d={jaws}/>
          <path fillRule="evenodd" d="M-145 -1 Q-152 -35 -123 -48L-46 -75 -6 -93 39 -98 55 -89 91 -96 127 -77 121 -37 134 -27 127 -5 111 6 109 22 87 23 79 8 59 7 21 14 -14 8 -52 10 -97 16 -135 12Z M-123 -29 Q-120 -43 -87 -42L-69 -34 -76 -25 -113 -19Z M-52 -24Q-42 -51 -5 -67L15 -66 4 -28 -15 -19 -40 -12Z M34 -42 34 -66 Q53 -87 74 -68L74 -44 60 -26 57 -9 46 -20Z M88 -31 91 -65 109 -70 112 -39 123 -28 98 -8Z"/>
          <g fill="none" strokeWidth="1.25">
            <path d="M-138 -17L-130 -4 -72 0 -31 -4 -15 -10 8 -9 29 -14 43 -29 M-96 -7 -69 -14 -63 -32 -33 -64 3 -80 26 -83 22 -49 16 -33 31 -24 M81 -74 88 -80 117 -73 M77 -18 77 1 98 10"/>
            <path d={series(17,i=>`M${-131+i*10} 6l3 -5`)}/>
          </g>
          <g transform="translate(97 17)">
            <g className="archive-jaw">
              <path d={series(12,i=>`M${-221+i*12} 28l6 ${-9-6*Math.sin(i*.3)} 4 10`)}/>
              <path fillRule="evenodd" d="M-233 29 Q-197 25 -138 28L-86 24 -66 9 -39 10 -18 0 7 1 18 17 -11 27 -60 47 -119 53 -191 60Q-227 60 -233 29Z M-117 35Q-76 31 -46 16L-66 37 -87 42Z"/>
              <path d="M-215 39 Q-197 49 -147 40L-105 31 M-164 51  -62 41 -22 19" strokeWidth="1.2" fill="none"/>
            </g>
          </g>
          <circle cx="97" cy="17" r="7" fill="none"/><circle cx="97" cy="17" r="2"/>
        </g>
      </g>
      <g transform="translate(105 768)" fill="#08304b" stroke="currentColor" opacity=".8">
        <path d="M-28 -30Q-23 -45 20 -35Q15 -9 27 42 Q-12 33 -28 -30Z"/>
        <path d="M-20 -30 Q-6 0 11 18L4 -24M0 0H117L161 35H230M68 18H114" fill="none"/>
        <path d={series(9,i=>`M${-18+i*3} ${-21+i*6}l4 -6`)}/>
      </g>
    </svg>
    <svg className="scene-wing wing-right" {...wing} color="#80dfff">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#4bddff" stopOpacity="0"/><stop offset="1" stopColor="#4bddff" stopOpacity=".26"/>
        </linearGradient>
      </defs>
      <g stroke="currentColor" fill="none" opacity=".51">
        <path d="M347 115V954 M81 117V981 M18 759H382M50 333H329M54 176H360" strokeDasharray="16 7 3 5"/>
        <path d={calipers} transform="translate(346 143) scale(-1 1)"/>
        <path d="M49 101H215L323 209 M49 105H154 M99 332H202L322 452 M83 809H225L256 852H318"/>
        <circle cx="194" cy="295" r="96"/><circle cx="194" cy="295" r="89" strokeDasharray="8 3"/>
      </g>
      <g transform="translate(194 295) rotate(-27)" stroke="currentColor" fill="#0b3957" strokeWidth="2">
        <Bone/>
        <path d="M-48 -41H51 M-48 -50v22 M51 -50v22 M0 -68V68" fill="none" strokeDasharray="5 4" strokeWidth="1"/>
      </g>
      <g transform="translate(199 604)" opacity=".83">
        <Dial/>
        <g stroke="#95eaff" strokeWidth="2.2" fill="#0b3957" strokeLinejoin="round">
          <g transform="translate(86 -59) rotate(58) scale(.86)"><Bone/></g>
          <g transform="translate(87 29) rotate(-35) scale(.75)"><Bone/></g>
          <g transform="translate(45 62)">
            <g className="archive-claw">
              <path d="M22 -32Q-15 0 -25 -50 Q-126 -109 -171 21Q-170 -53 -115 -88Q-58 -119 7 -74Q32 -66 27 -51Z"/>
              <path d="M-165 -7 Q-121 -136 5 -63M-151 -26Q-118 -125 -21 -67M-9 -62Q-21 -36 -3 -31Q18 -38 16 -54Z" fill="none" strokeWidth="1.4"/>
              <path d={series(15,i=>`M${-112+i*5} ${-84-Math.sin(.18*i)*9}l4 7`)} strokeWidth=".9"/>
            </g>
            <circle r="11" fill="none"/><circle r="4"/>
          </g>
        </g>
      </g>
      <g transform="translate(0 90)" opacity=".72">
        <g className="archive-scan">
          <rect x="28" width="320" height="82" fill={`url(#${id})`}/>
          <path d="M28 82H348" stroke="#95eaff" strokeWidth="1.4"/>
        </g>
      </g>
    </svg>
  </>;
}
