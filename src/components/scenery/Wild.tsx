import { useId, type ComponentType } from 'react'
import './wild.css'

type Side = { id: string; east: boolean }

// Both the intro and the main shell can be present during the opening fade.
function Wings({ Panel }: { Panel: ComponentType<Side> }) {
  const id = 'wild' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return <>
    <svg className="scene-wing wing-left" viewBox="0 0 400 1100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Panel id={id + 'w'} east={false} />
    </svg>
    <svg className="scene-wing wing-right" viewBox="0 0 400 1100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Panel id={id + 'e'} east />
    </svg>
  </>
}

export function Canopy() { return <Wings Panel={Forest} /> }
export function Caldera() { return <Wings Panel={Volcano} /> }
export function Horizon() { return <Wings Panel={Valley} /> }

// A curved rachis with tapered pairs of pinnae. Each row is one reusable path.
const pinnae = Array.from({ length: 23 }, (_, i) => {
  const f = i / 23
  const l = Math.round(13 + 53 * Math.sin(Math.PI * Math.pow(f, .73)))
  const x = Math.round(13 * f * f), y = -36 - 10 * i
  return [1, -1].map(s =>
    `M${x} ${y + s} q${s*l*.6} -5 ${s*l} ${-l*.47} q${-s*l*.32} -2 ${-s*l*.67} ${l*.19} l${-s*l*.33} ${l*.28-7}Z`
  ).join('')
}).join('')

function Forest({ id, east }: Side) {
  const fern = '#' + id + 'fern', leaf = '#' + id + 'leaf'
  const fans = east
    ? [[386,664,-29,1.13],[365,860,-65,1.14],[386,963,-31,1.46],[273,1124,-28,1.38],[206,1117,23,1.33]]
    : [[22,389,56,.91],[-25,605,46,1.2],[-18,980,14,1.29],[21,1004,45,1.28],[107,1110,71,1.14]]
  return <>
    <defs>
      <radialGradient id={id+'light'}>
        <stop stopColor="#e3ef78" stopOpacity=".56"/><stop offset=".4" stopColor="#87b94b" stopOpacity=".26"/>
        <stop offset="1" stopColor="#287b40" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id+'blade'} x1="0" y1="1" x2=".85" y2="0">
        <stop stopColor="#0a291e"/><stop offset=".65" stopColor="#29713e"/><stop offset="1" stopColor="#afd065"/>
      </linearGradient>
      <g id={id+'fern'}>
        <path d={pinnae} fill={`url(#${id}blade)`}/>
        <path d="M0 0Q-1-137 14-266L16-285L9-267Q-4-119-3 0" fill="#a4c160" opacity=".66"/>
        <path d={pinnae} fill="none" stroke="#b4e276" strokeWidth=".6" opacity=".45"/>
      </g>
      <g id={id+'leaf'}>
        <path d="M0 0C-65-50-50-121 29-171C19-133 69-61 0 0" fill={`url(#${id}blade)`}/>
        <path d="M0 0Q-16-87 29-171Q-51-116-35-58L-15-46L-34-51Q-28-19 0 0" fill="#082b1c" opacity=".55"/>
        <path d="M0 0Q-16-87 29-171M-4-38Q9-52 26-66M-3-66L-31-84M0-86L25-104M6-106L-21-118M-4-47L-29-62M10-119L24-129" fill="none" stroke="#b8d870" strokeWidth="1.4" opacity=".45"/>
      </g>
    </defs>
    <ellipse cx={east?128:257} cy={east?515:418} rx="390" ry="638" fill={`url(#${id}light)`}/>
    <g transform={east?'translate(400 0) scale(-1 1)':undefined}>
      <path d="M42 0Q159 216 66 515L13 901L0 887V0M138 0Q214 241 141 539L99 1029H163L156 637Q232 183 153 0M347 0L274 361L305 934H263L266 375L302 0" fill="#051f19" opacity=".42"/>
      <path className="wild-shaft" d="M281 0H362L21 959H0V798ZM390 0H412L83 1010H55Z" fill="#dcff8e" opacity=".07"/>
      <path d="M-27 89Q150 144 34 449C83 395 137 295 252 287C115 329 65 479 70 547Q89 659 3 812L-25 825Z" fill="#081f14"/>
      <path d="M30 728Q78 610 47 524T32 122M15 564Q0 343 113 254M67 450Q107 334 219 298" fill="none" stroke="#54883c" strokeWidth="3" opacity=".55"/>
      <path d="M77 36Q206 401 233 8M57 76Q322 224 354 12M74 82Q175 674 99 785" stroke="#386137" fill="none" strokeWidth="3"/>
      <g transform="translate(74 162) rotate(156) scale(.7)"><use href={fern}/></g>
      <g transform="translate(81 143) rotate(110) scale(.86)"><use href={fern}/></g>
      <g transform="translate(336 46) rotate(208) scale(1.28)" opacity=".52"><use href={leaf}/></g>
    </g>
    {east ? <>
      <path d="M319 563Q110 788 258 969M327 79Q118 244 213 438M280 121Q187 190 202 302" stroke="#6e974b" strokeWidth="2.5" fill="none"/>
      {Array.from({length:8},(_,i)=><g key={i} transform={`translate(${194+(i-4)**2*2.2} ${209+i*26}) rotate(${i%2?144:224}) scale(.32)`}><use href={leaf}/></g>)}
      <g transform="translate(138 472) rotate(-25)">
        <g className="wild-hover">
          <g className="wild-beat">
            <path d="M0 0Q-70-58-64-24Q-57-11 0 3Q-59-16-48 9Q-41 24 0 2Q47 24 49 9Q58-15 0 3Q64-10 64-24Q69-56 0 0Z" fill="#8cecdb" fillOpacity=".48" stroke="#ccf9c1" strokeWidth="1.7"/>
            <path d="M-59-26L0 0L59-26M-43 7L0 2L42 7" stroke="#ebffdf" fill="none" opacity=".65"/>
          </g>
          <path d="M-4-6Q-10 8-2 15L0 54L3 15Q9 6 4-6Z" fill="#15312b" stroke="#87e2a4" strokeWidth="1.6"/>
          <circle cy="-9" r="6" fill="#9beccd"/><path d="M0 16V43" stroke="#68adc3" strokeDasharray="3 3" strokeWidth="3"/>
        </g>
      </g>
      <path d="M217 1020Q208 859 150 763C76 637 217 643 198 702C186 735 136 709 161 686Q175 671 184 696" fill="none" stroke="#3e7737" strokeWidth="12" strokeLinecap="round"/>
      <path d="M150 768C73 634 221 639 200 703C187 738 133 710 159 684" stroke="#d3e365" strokeWidth="3" fill="none"/>
    </> : <>
      <g transform="translate(191 488) rotate(19)">
        <g className="wild-flutter">
          {[-1,1].map(sign=><g key={sign} transform={`scale(${sign} 1)`}>
            <g className="wild-beat">
              <path d="M0 0Q11-42 54-49C64-21 51-7 31 0Q44 31 17 35Q7 35 0 7Z" fill="#e2a137" stroke="#16261a" strokeWidth="5"/>
              <path d="M1 6L51-45M0 2Q23-14 52-16M34 0L1 3L23 34M19 2L35 14M2 1L19-33" fill="none" stroke="#443122" strokeWidth="2"/>
              <path d="M37-37L54-48L54-22Z" fill="#1a2a21"/>
              <circle cx="49" cy="-37" r="3" fill="#fff8c5"/><circle cx="22" cy="19" r="6" fill="#242d22"/>
            </g>
          </g>)}
          <path d="M-12-24Q0-18 0 5Q1-20 13-25" fill="none" stroke="#0b2219" strokeWidth="2"/>
          <ellipse rx="4" ry="19" fill="#13271c"/>
        </g>
      </g>
      {[-58,-31,-4,29,53,77].map((angle,i)=><g key={angle} transform={`translate(116 854) rotate(${angle}) scale(${1.1+i*.06})`}><use href={leaf}/></g>)}
    </>}
    {fans.map(([x,y,a,s],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <g className="wild-frond" style={{animationDelay: -i*1.7+'s'}}><use href={fern}/></g>
    </g>)}
  </>
}

// The left cone and the gorge opposite use different glowing channels.
const lavaCone = 'M167 404L173 429L149 479L124 500L138 517L115 540L78 554L39 619L-6 642M183 394L195 428L219 448L212 461L236 481L225 495L241 509L248 550L271 577L252 620L274 654L209 681L127 764L159 798L125 848L2 970M199 422L183 457L191 510L176 524L198 560L230 577L253 609'
const lavaGorge = 'M323 297L309 355L329 398L299 460L299 569L292 628L338 673L345 727L320 803L275 880L335 933L251 991M304 371L271 471L264 581L280 624L310 650M328 430L335 505L308 561L312 620L360 674L385 681L406 739'
function Volcano({ id, east }: Side) {
  const flow = east ? lavaGorge : lavaCone
  return <>
    <defs>
      <radialGradient id={id+'fire'}>
        <stop stopColor="#ffcf77" stopOpacity=".94"/><stop offset=".22" stopColor="#f85c18" stopOpacity=".82"/>
        <stop offset=".5" stopColor="#b52911" stopOpacity=".48"/><stop offset="1" stopColor="#801511" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={id+'stone'} x1="0" y1="0" x2=".4" y2="1">
        <stop stopColor="#4e2925"/><stop offset=".58" stopColor="#231a1c"/><stop offset="1" stopColor="#0e1016"/>
      </linearGradient>
      <linearGradient id={id+'smoke'} x1=".62" y1="1" x2=".3" y2="0">
        <stop stopColor="#d84e20"/><stop offset=".42" stopColor="#543133"/><stop offset="1" stopColor="#2b2023"/>
      </linearGradient>
      <path id={id+'plume'} d="M0 0Q3-54-38-91Q-93-95-81-135Q-145-186-94-222Q-104-252-60-245Q-24-308 18-260Q68-292 72-216Q112-178 76-132Q101-86 39-83Q-4-48 0 0Z" fill={`url(#${id}smoke)`}/>
      <path id={id+'flow'} d={flow} fill="none" strokeLinejoin="round" strokeLinecap="round"/>
    </defs>
    <ellipse cx={east?187:175} cy={east?586:379} rx="369" ry="412" fill={`url(#${id}fire)`}/>
    {east ? <>
      <path d="M0 474L68 520L99 509L205 532L287 443L400 465V859H0Z" fill="#64312a" opacity=".52"/>
      <g transform="translate(186 676) scale(-1.2 .97)"><use className="wild-fume" href={'#'+id+'plume'}/></g>
      <path d="M413 86L353 151L365 183L345 202L334 277L298 312L278 360L280 391L211 445L201 494L235 521L192 616L74 688L400 980Z" fill={`url(#${id}stone)`}/>
      <path d="M395 137L343 284L303 318L341 346L283 454L365 396L398 298ZM392 448L323 564L342 609L368 573L349 679L396 637Z" fill="#170f14"/>
      <path d="M344 202L334 277L298 312L278 360L281 391L211 445L201 494L235 521L194 615L258 500L225 480L237 445L302 386L297 358L322 313L341 289Z" fill="#d9532d"/>
      <path d="M393 225L341 319L348 362L320 432L362 399L347 421L401 384M263 416L220 474L253 489L227 556L255 519" fill="none" stroke="#8b3427" strokeWidth="3"/>
    </> : <>
      <g transform="translate(184 392)">
        <g transform="rotate(19) scale(1.14 1.3)"><use href={'#'+id+'plume'} className="wild-fume"/></g>
        <g transform="rotate(-23) scale(.87 .82)"><use href={'#'+id+'plume'} className="wild-fume wild-late"/></g>
      </g>
      <path className="wild-bolt" d="M81 103L168 160L143 178L183 206L178 226L224 274L169 229L172 207L124 173L151 159ZM137 178L95 220L96 210Z" fill="#ffdaa7"/>
      <g className="wild-vent" stroke="#ffbe65" strokeWidth="3" fill="none" strokeDasharray="4 13 8 39">
        <path d="M184 412Q181 211 102 346M185 404Q261 180 305 409M160 405Q118 293 63 450M165 423Q208 200 222 335"/>
      </g>
      <path d="M-18 565L82 486L130 433L142 400L169 408L196 396L237 455L264 467L287 515L325 528L412 604V932H-18Z" fill={`url(#${id}stone)`}/>
      <path d="M139 412L104 493L8 565L81 495ZM208 412L248 507L328 546L283 532L243 528L228 483ZM159 469L119 568L67 622L14 746L103 661L95 684L153 597Z" fill="#131016" opacity=".8"/>
      <path d="M0 555L82 486L130 433L142 400L169 408L196 396L237 455L264 467L287 515L325 528" stroke="#fd7437" strokeWidth="3" fill="none"/>
    </>}
    <g className="wild-magma">
      <use href={'#'+id+'flow'} stroke="#d33f14" opacity=".17" strokeWidth="32"/>
      <use href={'#'+id+'flow'} stroke="#ff4c13" opacity=".43" strokeWidth="13"/>
    </g>
    <use href={'#'+id+'flow'} stroke="#ff6d22" strokeWidth="5"/>
    <use href={'#'+id+'flow'} stroke="#ffdf88" strokeWidth="2.7" strokeDasharray="27 10 4 13 8 9" className="wild-lava"/>
    {east ? <>
      <ellipse cx="155" cy="673" rx="291" ry="206" fill={`url(#${id}fire)`}/>
      <path d="M-10 730L87 686L126 690L160 672L238 695L241 714L286 711L337 774L358 796L419 777L415 1110H-10Z" fill="#191419"/>
      <path d="M18 718L87 686L126 690L160 672L238 695L241 714L286 711L337 774" fill="none" stroke="#ff9946" strokeWidth="3"/>
      <g transform="translate(187 634) scale(.94)" fill="#1d1519">
        <path d="M-13-9L-6 15L-34 34L-29 54L-47 58L-44 60L-20 59L-20 39L14 21L23-7Z" fill="#3b2321"/>
        <path d="M-62-45Q-37-66 11-56C81-48 112-6 227-43Q162-5 76-16L32-16Q-12 9-63-17Q-74-21-91-16L-78-41Z"/>
        <path d="M-1-39Q-29-23-19 6L6 28L14 58L-4 64L28 64L16 23L6 2Q35-27 11-43M-53-29L-50-6L-61 0L-49-2L-45 4L-37-21Z"/>
        <path d="M-65-43Q-37-66 11-56C81-48 112-6 227-43" fill="none" stroke="#ffad56" strokeWidth="2"/>
        <g className="wild-horns">
          <path d="M-59-44L-89-47L-104-66L-101-47L-117-44L-133-23L-128-15L-104-22L-123-11L-114-8L-89-16L-57-18Z"/>
          <path d="M-132-22L-117-44L-101-47L-104-66L-89-47L-64-44" fill="none" stroke="#ffa14a" strokeWidth="1.5"/>
          <circle cx="-103" cy="-35" r="1.8" fill="#ff9849"/>
        </g>
      </g>
      <path d="M79 744L169 702L122 776L76 857L95 774L5 822ZM176 715L224 721L290 791L208 768L171 832ZM345 816L405 793L333 994L314 945Z" fill="#452425"/>
    </> : <>
      <path d="M0 664L105 639L146 676L97 694L120 733L48 762L0 745ZM126 878L215 772L241 734L306 714L339 668L417 701V1041L189 1002Z" fill="#171419"/>
      <path d="M23 670L104 646L75 674L122 677L86 688L98 725L78 692L0 734ZM167 840L243 741L309 722L334 693L266 776L251 845L239 799Z" fill="#663022"/>
      <path d="M400 994L343 904L313 889L308 869L244 842L211 793L161 816M343 904L310 937L241 950M247 844L271 787L252 777" fill="none" stroke="#dd491b" strokeWidth="3" className="wild-magma"/>
    </>}
    <path d="M0 903L92 964L117 959L224 1008L319 971L337 973L403 919V1100H0Z" fill="#0a0c12"/>
  </>
}

const cypress = Array.from({length:16},(_,i)=>{
  const w = 7 + i * 2.2 + (i % 4) * 2
  const y = -177 + i * 9
  return `M0 ${y}l${-w*.66} 15l6 -2l${-w*.42-5} 10L0 ${y+16}l${w} 8l${-w*.49} -10l5 1Z`
}).join('')

function Valley({ id, east }: Side) {
  const tree = '#'+id+'pine'
  return <>
    <defs>
      <linearGradient id={id+'sky'} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#6f3454" stopOpacity="0"/><stop offset=".27" stopColor="#ae4c59" stopOpacity=".56"/>
        <stop offset=".62" stopColor="#ff9059"/><stop offset=".85" stopColor="#903945"/><stop offset="1" stopColor="#301832"/>
      </linearGradient>
      <radialGradient id={id+'dusk'}>
        <stop stopColor="#fffab3" stopOpacity=".93"/><stop offset=".38" stopColor="#ffac65" stopOpacity=".58"/>
        <stop offset="1" stopColor="#ff9952" stopOpacity="0"/>
      </radialGradient>
      <path id={id+'pine'} d={cypress+'M0-189L-4 0H4Z'} />
      <path id={id+'cloud'} d="M-142 0L-84-7Q-64-24-42-18Q-6-49 20-21Q42-26 52-11L131-3L40 1L53 4L-84 5L-68 1Z"/>
    </defs>
    <rect width="400" height="1100" fill={`url(#${id}sky)`}/>
    <circle cx={east?85:201} cy={east?573:469} r="303" fill={`url(#${id}dusk)`}/>
    {!east && <circle cx="201" cy="469" r="92" fill="#ffdc8f"/>}
    <g className="wild-clouds" fill="#ffa275" opacity=".55">
      <use href={'#'+id+'cloud'} transform={east?'translate(154 320)':'translate(68 232)'}/>
      <use href={'#'+id+'cloud'} transform={east?'translate(342 389) scale(-.65 .58)':'translate(292 410) scale(-.84 .5)'}/>
      <use href={'#'+id+'cloud'} transform={east?'translate(85 557) scale(.92 .32)':'translate(75 493) scale(1.1 .42)'}/>
    </g>
    <g transform={east?'translate(400 0) scale(-1 1)':undefined}>
      <path d="M0 455L42 478L80 527L138 550L166 547L273 597L350 566L409 520V730H0Z" fill="#bc5651"/>
      <path d="M0 545L173 598L201 621L237 596L310 566L314 519L345 498L374 497L405 465V755H0Z" fill="#914054"/>
      <path d="M0 517L54 534L68 584L97 617L126 622L155 646L228 663L312 700L405 713V783H0Z" fill="#66304f"/>
      <path d="M0 558L53 592L62 601L69 634L163 675L184 677L237 719L405 730V844H0Z" fill="#432141"/>
    </g>
    {east ? <>
      <g className="wild-flock" fill="#301933">
        {[[206,413,1.2],[78,354,.48],[226,293,.37],[142,502,.66]].map(([x,y,k],i)=>
          <g key={i} transform={`translate(${x} ${y}) rotate(${13-i*9}) scale(${k})`}>
            <g className="wild-glide" style={{animationDelay:-i*.91+'s'}}>
              <path d="M-10 3L-49-27Q-69-24-104 2Q-59-15-48-13Q-22 13-1 9Z"/>
              <path d="M0 0L44-46Q83-51 105-21Q81-33 52-32Q26 10 2 9Z"/>
            </g>
            <path d="M-41 2L-20-7L-5-15L-11-5L5 0L23 15L5 10L9 19L-19 1Z"/>
          </g>)}
      </g>
      <path d="M401 586L350 611L277 646L257 681L174 717L158 755L109 768L123 811L212 856L287 1099H410Z" fill="#301a31"/>
      <path d="M286 652L271 705L187 749L233 716L279 678ZM372 634L352 697L237 798L292 729L269 738Z" fill="#6e344e"/>
      <g fill="#371e35">
        <use href={tree} transform="translate(254 701) scale(.67)"/>
        <use href={tree} transform="translate(338 637) scale(1.01)"/>
        <use href={tree} transform="translate(284 657) scale(.91)"/>
      </g>
    </> : <>
      <path d="M0 733L411 714V1040L0 896Z" fill="#ba5355"/>
      <path d="M114 734H313L279 750H78L172 742ZM205 783L328 790L259 794H147ZM-20 832L249 823L229 832L140 835ZM131 867L218 861L283 876Z" fill="#ff985e" opacity=".54"/>
      <path className="wild-water" d="M126 748H260M176 756H249M110 769H299M165 785H292M145 807H221M115 834H222M207 848H261" stroke="#ffcf89" strokeWidth="3" strokeDasharray="11 6 35 6 14 8"/>
      <path d="M0 644L54 650L112 674L220 682L239 716L217 726L219 755L186 767L154 809L146 856L0 901Z" fill="#2d182f"/>
      <g fill="#2d182f" transform="translate(141 625)">
        <path d="M-19-14L-44 10L-58 43L-48 48L-68 47L-64 33L-63 6L-48-14ZM20-10L28 52L39 60L16 58L3 6L-11-8Z" fill="#552345"/>
        <path d="M-76-20Q-48-51 9-43Q42-38 47-58L59-33Q51-12 36 4L42 51L52 61L32 61L19 5L-25 4L-30 31L-26 50H-44L-49 15Q-68 5-71-10Q-118-20-161-52Q-120-33-76-20Z"/>
        <g className="wild-neck">
          <path d="M15-38C64-51 27-155 80-172Q94-180 110-163L108-157Q90-159 84-153C62-132 84-36 34-8Z"/>
          <circle cx="93" cy="-167" r="1.6" fill="#ffaf6b"/>
        </g>
      </g>
    </>}
    <path d={east?'M0 935L110 916L220 854L292 843L365 747L413 723V1100H0Z':'M0 783L120 864L269 926L400 983V1100H0Z'} fill="#211228"/>
    <g fill="#211228">
      {(east?[[29,971,.83],[133,934,1.2],[188,954,.78],[309,859,1.37],[382,803,1.32]]:[[15,848,1.37],[56,890,.68],[115,905,.87],[229,943,.38],[333,998,.7]]).map(([x,y,k],i)=>
        <use key={i} href={tree} transform={`translate(${x} ${y}) scale(${k})`}/>
      )}
    </g>
  </>
}
