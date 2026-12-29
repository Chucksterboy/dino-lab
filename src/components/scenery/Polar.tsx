import { useId } from 'react';
import './polar.css';

const frame = { viewBox: '0 0 400 1100', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true } as const;

function Starburst({ x, y, size }: {x: number; y: number; size: number}) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path className="polar-glint" fill="currentColor" d="M0-19Q.8-2 3-2L13 0Q1 1 1 4L0 20Q-1 1-4 1L-13 0Q-2-1-1-5Z"/>
  </g>;
}

// Midnight Lagoon. Long, low shafts of turquoise light fan down from the surface.
function Shallows({ flip = false }: {flip?: boolean}) {
  const beam = useId();
  const pool = useId();
  return <g transform={flip ? 'translate(400 65) scale(-1 1)' : undefined}>
    <defs>
      <linearGradient id={beam} x1="0" y1="0" x2=".3" y2="1">
        <stop stopColor="#86ffe8" stopOpacity=".43"/>
        <stop offset="1" stopColor="#2be0ea" stopOpacity="0"/>
      </linearGradient>
      <radialGradient id={pool}>
        <stop stopColor="#18b6b2" stopOpacity=".55"/>
        <stop offset="1" stopColor="#007a91" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="140" cy="208" rx="485" ry="620" fill={`url(#${pool})`}/>
    <g fill={`url(#${beam})`} className="polar-rays">
      <path d="M-67 85L24 84 395 765 246 746ZM33 86L52 86 482 735ZM74 86H112L585 555ZM-90 87H-74L172 834Z"/>
      <path opacity=".42" d="M-40 85H18L230 840ZM-62 84H42L612 732ZM114 86H183L678 476Z"/>
    </g>
    <g fill="none" stroke="#b1fff1" strokeLinecap="round" opacity=".31" className="polar-surface">
      <path strokeWidth="3" d="M-20 83q77 1 108-2l-47 8 131-6-39 7 109-3M122 103l73-5m-202 3 81-4"/>
      <path d="M-33 120l156-9-68 11 182-10-78 7 127-3M151 80l145-7-33 9 92-4M-12 64l92 2 46-4M282 137l95-4M85 135l98-5"/>
    </g>
  </g>;
}

function Coelacanth() {
  const skin = useId();
  return <g className="polar-fish" stroke="#44b7b0" strokeWidth="1.15" strokeLinejoin="round">
    <defs>
      <linearGradient id={skin} x2="0" y2="1">
        <stop stopColor="#3fada8"/><stop offset=".2" stopColor="#156674"/><stop offset=".62" stopColor="#082837"/>
        <stop offset="1" stopColor="#16818b"/>
      </linearGradient>
    </defs>
    <g className="polar-tail" fill="#0a434c">
      <path d="M76-13Q119-40 146-29L137-8 155-6 159 1 138 6 146 27Q113 34 76 14Z"/>
      <path fill="none" d="M82-6L142-26M82-2L139-14M82 0H153M82 4L139 12M82 8L142 25"/>
    </g>
    <path fill="#0c4857" d="M-62-27Q-70-38-65-61L-39-54-16-34M20-22L55-44Q71-36 77-23L55-14M28 21L70 37Q77 31 81 19L62 13M-37 27Q-20 52 1 41L-14 25"/>
    <path fill="none" d="M-61-55L-50-29M-53-53L-39-31M43-21L61-38M46 21L69 33"/>
    <path fill={`url(#${skin})`} d="M-141 2Q-140-20-114-27C-68-49-13-36 45-22Q72-15 95-19L101 16Q66 13 41 21C-42 42-108 40-133 17L-137 10-120 7Z"/>
    <path stroke="#a5fff0" fill="none" d="M-137-7Q-124-27-74-34T23-26M-139 3Q-116 10-98-3M-108 17Q-102 9-97 8"/>
    <path fill="#103f49" d="M-91-20Q-56 4-89 24Q-67 22-65 7L-57-8Q-62-19-91-20Z"/>
    <path fill="none" d="M-98-21Q-68-6-92 16M-67-27Q-38-7-68 20M-53-20Q-29-9-47 6M-45-5Q17-1 91-4"/>
    <circle cx="-116" cy="-10" r="6.7" fill="#041921" stroke="#73d2c7"/>
    <circle cx="-117" cy="-11" r="2.8" fill="#b9fff2" stroke="none"/>
    <g fill="#99ebe0" opacity=".54" stroke="none">
      {Array.from({length: 36}, (_,i) => <ellipse key={i} cx={-46+(i*37%132)} cy={(i*31%37-18)*(1-i%3*.15)} rx={i%4+1} ry={1+i%2}/>)}
    </g>
    <g className="polar-fin">
      <path fill="#125560" d="M-63 8Q-44 7-26 20L-7 29Q-12 45-34 45L-42 30Q-58 27-63 8Z"/>
      <path d="M-40 19L-15 35M-46 19L-25 41M-53 17L-34 37" fill="none"/>
    </g>
  </g>;
}

// Build the shell suture lines along a logarithmic spiral, progressively widening at the mouth.
function shellPoint(i: number) {
  const angle = i * .095 - 12.6;
  const r = 4.2 * Math.exp(i * .021);
  return [Math.cos(angle) * r, Math.sin(angle) * r].map(k => +k.toFixed(2));
}
const spiral = Array.from({length: 145}, (_, i) => shellPoint(i));
function Ammonite() {
  const glaze = useId();
  return <g stroke="#77e4cd" strokeWidth="1.35" fill="none">
    <defs><radialGradient id={glaze} cx=".46" cy=".34" r=".65">
      <stop stopColor="#062338"/><stop offset=".54" stopColor="#14727b"/><stop offset="1" stopColor="#79ddbe"/>
    </radialGradient></defs>
    <g strokeWidth="2" className="polar-feelers" strokeLinecap="round">
      <path d="M50 52Q82 20 113 44T161 35M59 57Q94 28 127 56Q146 73 171 54M58 60Q81 41 111 76T147 91M63 57Q87 38 96 63T116 99Q138 122 158 98M60 51Q93 34 103 16T134 2"/>
      <path strokeWidth="4.5" stroke="#4ebaaf" d="M57 56Q85 38 111 65T161 78M57 49Q84 29 104 29T143 17"/>
    </g>
    <path fill="#278481" d="M22 38Q49 28 74 38Q96 47 67 67Q54 75 39 72Z"/>
    <circle cx="70" cy="53" r="7" fill="#04303b"/><circle cx="72" cy="51" r="2.5" fill="#eaffeb"/>
    <path fill={`url(#${glaze})`} d={`M ${spiral.join(' ')} Q14 56 0 0Z`}/>
    <g stroke="#b0ffdd" opacity=".72">
      {Array.from({length: 25}, (_,i) => {
        const t = 72+i*3;
        const [x,y] = spiral[t-4];
        return <path key={i} d={`M${spiral[t-66]} Q${x*.7} ${y*.7} ${spiral[t]}`}/>;
      })}
    </g>
    <path stroke="#053947" strokeWidth="2.5" d={`M ${spiral.join(' ')}`}/>
  </g>;
}

function Kelp({ x, y, size }: { x: number; y: number; size: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g className="polar-kelp" style={{animationDelay:`-${x%9}s`}}>
      <path d="M0 4C-3-105 58-153 27-251S16-379 42-410" stroke="#24988b" strokeWidth="4" fill="none"/>
      {Array.from({length:11}, (_,i) => {
        const scale = 1-i*.056;
        return <g key={i} transform={`translate(${[4,11,22,30,35,35,28,20,13,12,20][i]} ${-31-i*34}) scale(${(i%2?1:-1)*scale} ${scale})`}>
          <path fill={i%2?'#077266':'#11575b'} d="M0 0C33-57 11-97 73-117C118-132 101-160 123-181C121-169 141-132 88-95C57-73 80-42 0 0Z"/>
          <path stroke="#48c4aa" strokeWidth="1.5" fill="none" d="M0 0C49-49 26-85 78-109Q112-124 120-154"/>
        </g>;
      })}
    </g>
  </g>;
}

function Shoal() {
  return <g className="polar-school" fill="#65d0bc">
    {[[0,0,1],[44,16,.8],[55,-30,.7],[85,-5,1.1],[145,5,.85],[106,43,.7],[165,40,.6],[12,51,.73],[66,66,.5]].map(([x,y,s]) =>
      <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 0Q11-8 26 0L35-7 33 0 36 6 26 2Q11 9 0 0Z"/>)}
  </g>;
}

export function Tide() {
  return <>
    <svg className="scene-wing wing-left" {...frame}>
      <Shallows/>
      <g transform="translate(96 263) rotate(-8)" opacity=".5"><Shoal/></g>
      <g transform="translate(196 461) rotate(8) scale(.9)"><Coelacanth/></g>
      <g opacity=".51"><Kelp x={300} y={1100} size={.8}/><Kelp x={36} y={1041} size={1.24}/></g>
      <path fill="#04232a" d="M-5 900L56 885 138 979 186 986 296 1042 415 1016V1110H-5Z"/>
      <Kelp x={131} y={1095} size={.98}/><Kelp x={248} y={1120} size={.58}/>
    </svg>
    <svg className="scene-wing wing-right" {...frame}>
      <Shallows flip/>
      <g transform="translate(316 285) scale(-.87 .87)" opacity=".34"><Shoal/></g>
      <g transform="translate(210 541) scale(-.93 .93) rotate(-13)"><g className="polar-float"><Ammonite/></g></g>
      <g transform="translate(283 412) scale(-.4 .4)" opacity=".60"><g className="polar-float polar-float-small"><Ammonite/></g></g>
      <g opacity=".49"><Kelp x={104} y={1100} size={.8}/><Kelp x={344} y={1070} size={1.28}/></g>
      <path fill="#031e28" d="M-5 1058L100 1020 160 1038 195 994 292 969 302 908 415 893V1110H-5Z"/>
      <Kelp x={268} y={1088} size={.86}/>
    </svg>
  </>;
}

// Ice Age. Serrated high peaks to the west, a sculpted ice shelf to the east.
function PolarSky({east=false}:{east?:boolean}) {
  const light = useId();
  return <g transform={east?'translate(400 147) scale(-1 1)':undefined}>
    <defs><radialGradient id={light}>
      <stop stopColor="white" stopOpacity=".95"/><stop offset=".7" stopColor="#bceafa" stopOpacity=".7"/>
      <stop offset="1" stopColor="#84c7ee" stopOpacity="0"/>
    </radialGradient></defs>
    <circle cx="247" cy="291" r="356" fill={`url(#${light})`}/>
    <circle cx="247" cy="291" r="42" fill="white" opacity=".86"/>
    <g fill="white" className="polar-cloud">
      <path d="M-90 296Q12 278 66 284L56 277Q148 286 292 291L147 295 194 300 54 292Z"/>
      <path d="M81 343Q211 322 389 314L366 321 539 315 379 335 275 333 316 328Z"/>
    </g>
    <path fill="#aecce4" d="M-18 403L10 370 41 417 88 384 114 408 191 359 222 400 259 375 293 394 357 348 403 393V725H-18Z"/>
    <path fill="#f0fbff" d="M41 417L88 384 66 415 75 409 52 430ZM114 408L191 359 153 410 170 368 135 413ZM222 400L259 375 248 392 256 389 225 414ZM293 394L357 348 345 375 330 379 311 419Z"/>
    <path fill="#83afcb" d="M-18 510L81 428 105 449 140 416 206 486 221 475 270 493 333 434 350 457 418 393V835H-18Z"/>
    <path fill="#d6edf4" d="M-18 510L81 428 58 481 60 449 31 492ZM105 449L140 416 133 444 87 503ZM270 493L333 434 297 498 318 448Z"/>
  </g>;
}

function AlpineWind({east=false}:{east?:boolean}) {
  return <g transform={east?'translate(400 77) scale(-1 1)':undefined} fill="none" stroke="white" strokeLinecap="round">
    <g className="polar-gust">
      <path strokeWidth="2.6" d="M-193 431C-34 446 46 379 212 370Q251 369 274 372M-97 458Q54 450 178 404"/>
      <path d="M-104 442C29 428 102 378 230 379M-46 482Q96 436 161 425M108 448L219 411"/>
    </g>
    <g className="polar-gust polar-gust-low">
      <path strokeWidth="3" d="M-203 785Q-71 783 96 765T335 724M-126 765Q94 755 162 737"/>
      <path d="M-137 802C18 773 99 792 199 757M109 736L238 709M46 792Q185 788 277 748"/>
    </g>
  </g>;
}

function Spruce({x,y,s}:{x:number;y:number;s:number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-3 0V-41L-46-33-22-62-39-54-15-91-29-81-11-125-18-119 0-187 16-123 11-126 28-89 15-94 39-60 22-63 49-30 3-42V0Z" fill="#365c77"/>
    <path d="M0-187L-18-119-5-132-1-127 4-144 12-133ZM-12-121L-31-82-9-97-3-94 4-116 21-101 12-124 1-114ZM-17-85L-41-54-12-70-2-66 2-78 13-72 21-79 0-89ZM-30-54L-48-32-10-43 1-39 6-50 28-42 22-52-2-50Z" fill="#e3f5ff"/>
  </g>;
}

export function Glacier() {
  const glacier = useId();
  return <>
    <svg className="scene-wing wing-left" {...frame}>
      <PolarSky/>
      <path fill="#527ca1" d="M-6 535L42 479 59 507 115 412 125 421 154 379 186 441 195 437 256 533 279 522 326 586 340 569 427 658V978H-6Z"/>
      <path fill="#a5cae6" d="M-6 535L42 479 30 551-6 650ZM59 507L115 412 125 421 154 379 111 556 92 579 40 702 67 568 36 620ZM111 556L164 453 144 562 167 519 94 694ZM195 437L181 522 237 645 202 524ZM256 533L245 630 279 522 326 586 297 562 300 644Z"/>
      <path fill="#fbffff" d="M-6 535L42 479 59 507 46 509 40 497 13 553 17 534-6 580ZM59 507L115 412 125 421 154 379 186 441 195 437 236 501 212 479 196 467 198 501 176 463 184 510 153 410 117 539 126 468 96 531 108 472 76 560 84 519 27 629ZM256 533L279 522 326 586 299 569 283 546 263 606Z"/>
      <path fill="#749ab8" d="M0 702L136 631 178 646 219 629 322 700 405 673 410 999H0Z"/>
      <path fill="#d3ecf5" d="M0 695L135 629 175 645 221 624 324 700 270 677 219 640 152 667 168 650 128 647 49 708-8 728Z"/>
      <path fill="#ecfaff" d="M-8 778L54 741 164 761 223 725 281 764 413 706V1111H-8Z"/>
      <path fill="#badbec" d="M-4 794L56 758 149 775 224 739 202 777 366 735 172 803 96 783ZM-8 936Q202 806 414 804V938L248 895Z"/>
      <g opacity=".49">{Array.from({length:13},(_,i)=><Spruce key={i} x={i*34-9} y={902-i*6} s={.29+(i*3%7)*.041}/>)}</g>
      <path fill="#f0fbff" d="M-8 929Q156 850 411 804L408 850Q205 910-20 1005Z"/>
      <Spruce x={18} y={1045} s={1.46}/><Spruce x={110} y={991} s={1.19}/><Spruce x={170} y={984} s={.91}/><Spruce x={236} y={992} s={.59}/>
      <path fill="#c4e3ee" d="M-9 992Q133 943 410 1015V1110H-9Z"/>
      <path fill="white" d="M-9 991Q156 937 411 1016Q198 993 31 1032L106 1001Z"/>
      <AlpineWind/>
      <g color="white"><Starburst x={154} y={379} size={1.6}/><Starburst x={222} y={625} size={.83}/><Starburst x={122} y={893} size={.88}/></g>
    </svg>
    <svg className="scene-wing wing-right" {...frame}>
      <defs>
        <linearGradient id={glacier} x2=".3" y2="1">
          <stop stopColor="#f6feff"/><stop offset=".4" stopColor="#85d3e8"/><stop offset=".8" stopColor="#3278a1"/><stop offset="1" stopColor="#113d63"/>
        </linearGradient>
      </defs>
      <PolarSky east/>
      <path fill={`url(#${glacier})`} d="M-10 702L52 682 80 644 91 650 122 635 141 582 213 544 239 567 250 501 282 448 331 470 344 454 419 395V931L280 959-10 907Z"/>
      <path fill="#5095bb" d="M416 431L359 496 331 471 352 621 326 747 311 531 274 486 298 688 262 545 230 663 226 571 181 593 154 628 146 789 122 651 93 683 65 803 54 695 17 738 1 884 202 918 423 902Z"/>
      <path fill="#a7f3ff" d="M396 415L357 508 364 613 383 557ZM286 457L262 526 260 631 276 548 300 681ZM232 565L216 602 218 702 240 638ZM154 608L188 578 166 708ZM57 686L79 663 59 754Z"/>
      <path fill="#d8ffff" d="M415 395L344 454 331 470 282 448 250 501 239 567 213 544 141 582 122 635 91 650 80 644 52 682-10 702V730L53 693 79 662 100 684 132 649 167 625 209 575 234 591 257 557 277 488 289 495 304 470 338 490 348 482 371 474Z"/>
      <path fill="#245578" d="M142 939Q143 776 206 696L235 665 289 708 330 819 328 949Z"/>
      <path fill="#102f53" d="M187 936L186 789 232 712 258 743 288 821 301 954Z"/>
      <path fill="#8fe6ef" d="M151 848L168 750 202 689 239 658 297 699 330 809 279 715 260 755 262 699 249 685 238 735 230 698 197 728 187 786 182 752Z"/>
      <path fill="none" stroke="#e7fdff" strokeWidth="2" d="M140 904L144 820 157 769 186 707 240 647 303 699 330 811M110 667L90 840 77 851 59 895M331 482L348 600 344 683 358 768"/>
      <path fill="#6faccb" d="M-8 898L80 889 147 914 225 895 280 916 362 891 409 913V1108H-8Z"/>
      <path fill="#457c9b" d="M187 898L256 895 293 919 221 923 259 937 131 943 204 925 157 919Z"/>
      <path fill="#e3fbff" d="M-12 882L58 866 97 893 157 896 94 920-8 910ZM293 911L326 877 380 862 426 892V911ZM78 987L121 965 208 949 275 979 190 1001ZM179 1055L286 1008 347 1034 410 1019V1100L288 1083Z"/>
      <path fill="#a1e4ef" d="M78 987L190 1001 275 979 254 996 195 1015 105 1004ZM294 911H426L318 929Z"/>
      <g stroke="#f2ffff" fill="none" className="polar-ripple">
        <path d="M-28 932L118 929M121 935L219 929M256 952L428 948M18 1018L110 1012M13 1050L187 1042M219 920L273 919"/>
      </g>
      <AlpineWind east/>
      <g color="white"><Starburst x={283} y={450} size={1.48}/><Starburst x={123} y={637} size={1.15}/><Starburst x={232} y={710} size={.79}/></g>
    </svg>
  </>;
}

// Moonflight. Translucent arcs, satellite trails and folded northern lights.
function Stars({east=false}:{east?:boolean}) {
  const tail = useId();
  return <g transform={east?'translate(400 -103) scale(-1 1)':undefined}>
    <defs><linearGradient id={tail}>
      <stop stopColor="#d9a9ff" stopOpacity="0"/><stop offset="1" stopColor="white"/>
    </linearGradient></defs>
    <g fill="#ebdafd">{Array.from({length:74},(_,i)=><circle key={i}
      cx={i*157%399} cy={(i*i*3+17*i)%857} r={.45+i%6*.18} opacity={.3+(i%5)*.14}/>)}</g>
    <g color="#f2ddff"><Starburst x={87} y={282} size={.68}/><Starburst x={307} y={672} size={.8}/><Starburst x={292} y={174} size={.41}/></g>
    <g className="polar-comet" style={{animationDelay:east?'-9s':'-1s'}}>
      <path transform="translate(5 156) rotate(29)" d="M-90 0L63-1.5 69 0 63 1.5Z" fill={`url(#${tail})`}/>
    </g>
  </g>;
}

function Curtain({east=false}:{east?:boolean}) {
  const veil = useId();
  const line = useId();
  const wave = 'M-30 345C82 370 72 267 201 300S308 225 450 244';
  return <g transform={east?'translate(0 108)':'translate(400 394) scale(-1 .96)'} opacity={east ? .95 : .72}>
    <defs>
      <linearGradient id={veil} x1="0" y1="0" x2=".1" y2="1">
        <stop stopColor="#50469b" stopOpacity="0"/><stop offset=".6" stopColor="#8167ef" stopOpacity=".18"/>
        <stop offset=".88" stopColor="#ae8aff" stopOpacity=".59"/><stop offset="1" stopColor="#6df9fc" stopOpacity=".73"/>
      </linearGradient>
      <linearGradient id={line}>
        <stop stopColor="#5debf3"/><stop offset=".44" stopColor="#b7b3ff"/>
        <stop offset=".57" stopColor="#f882ff"/><stop offset="1" stopColor="#7253ed"/>
      </linearGradient>
    </defs>
    <g className="polar-veil">
      <path fill={`url(#${veil})`} d={wave+'L498-6H-32Z'}/>
      <path fill="none" strokeWidth="2.5" stroke={`url(#${line})`} d={wave}/>
      <path fill="none" stroke={`url(#${line})`} d="M-30 331C43 377 90 249 183 284S346 226 450 232"/>
      <path fill={`url(#${veil})`} opacity=".51" d="M-50 290Q98 206 157 279T337 370Q404 321 460 338L523-35H-31Z"/>
      <g stroke={`url(#${veil})`} opacity=".53">
        {Array.from({length:38},(_,i)=>{
          const x=i*11;
          const y=294+Math.cos(i*.2)*21-i;
          return <path key={i} strokeWidth={1+i%5} d={`M${x+41} ${i*31%101}L${x} ${y}`}/>;
        })}
      </g>
    </g>
  </g>;
}

function NightRange({east=false}:{east?:boolean}) {
  return <g transform={east?'translate(400 38) scale(-1 1)':undefined}>
    <path fill="#4b427f" d="M-8 792L20 771 81 813 163 745 182 764 226 720 271 803 328 744 390 821 420 799V1049H-8Z"/>
    <path fill="#8785ce" d="M81 813L163 745 141 795 153 768 101 818ZM182 764L226 720 206 779 210 749 180 795ZM271 803L328 744 307 794 310 767Z"/>
    <path fill="#2e2357" d="M-12 876L102 817 169 891 250 854 310 878 435 794V1035H-12Z"/>
    <path fill="#181933" d="M-10 795L46 836 77 880 201 923 269 920 422 859V1107H-10Z"/>
    <path fill="#483276" d="M-8 1010L110 974 289 947 422 949V1108H-8Z"/>
    <path fill="#9671cb" opacity=".72" d="M-8 1031L114 1001 284 972 421 969 252 984 263 990 143 1001ZM-6 1076L80 1055 166 1057Z"/>
    <path fill="#100f27" d="M-9 959L32 977 94 977 123 993-10 1033ZM119 1120L218 1057 267 1051 389 993 420 986V1120Z"/>
  </g>;
}

export function Aurora() {
  const moon = useId();
  const glow = useId();
  return <>
    <svg className="scene-wing wing-left" {...frame}>
      <defs>
        <radialGradient id={glow}>
          <stop stopColor="#e099ff" stopOpacity=".85"/><stop offset="1" stopColor="#5141fc" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id={moon} cx=".85" cy=".22" r=".92">
          <stop stopColor="#ffedff"/><stop offset=".5" stopColor="#ccbaff"/><stop offset="1" stopColor="#7b68c1"/>
        </radialGradient>
      </defs>
      <Stars/>
      <Curtain/>
      <g transform="translate(188 423)">
        <circle r="255" fill={`url(#${glow})`}/>
        <circle r="89" fill={`url(#${moon})`} stroke="#e5c8ff" strokeWidth="2"/>
        <path fill="#4e4894" opacity=".49" d="M-36-81A89 89 0 0 0 65 61Q-54 41-36-81Z"/>
        <g fill="#6d60b1" stroke="#ecddff" opacity=".29">{[[22,-38,15],[46,-24,7],[12,-5,8],[48,32,18],[27,39,8],[-26,-14,12],[-28,30,21],[-55,14,8],[4,56,6],[-11,-64,7]].map(([x,y,r])=>
          <circle key={x} cx={x} cy={y} r={r}/>)}</g>
        <g fill="none" stroke="#d3b6ff" opacity=".58">
          <circle r="129"/><circle r="138" strokeDasharray="2 13"/><circle r="178" strokeDasharray="68 32 3 32"/>
          <path d="M-174 81Q-142 99-50 55T173-81" stroke="#fff5fb" strokeWidth="1.7"/>
        </g>
        <g className="polar-orbit"><circle r="9" cx="129" fill="#a880e1" stroke="#efd5ff"/><circle cy="-178" r="4" fill="#ffeaff"/></g>
      </g>
      <NightRange/>
    </svg>
    <svg className="scene-wing wing-right" {...frame}>
      <Stars east/><Curtain east/>
      <g fill="#ffdeff">
        <path stroke="#deb4fc" fill="none" opacity=".51" d="M67 519L145 467 226 500 314 463 357 519 284 544 226 500"/>
        {[[67,519],[145,467],[226,500],[314,463],[357,519],[284,544]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.8"/>)}
      </g>
      <g className="polar-glider" fill="#0d1025" stroke="#b9aaff" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M46 619L137 595 142 589 176 570 156 590 178 604 236 551 334 531 255 570 207 624 232 637 199 634 192 639 159 613 145 603Z"/>
        <path d="M162 607L114 644 85 739 136 660 187 628Z"/>
        <path fill="#594096" stroke="none" d="M252 568L225 603 238 566 301 542ZM116 646L152 625 121 652 97 715Z"/>
      </g>
      <NightRange east/>
    </svg>
  </>;
}
