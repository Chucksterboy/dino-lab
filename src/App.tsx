import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { FlaskConical, Database, Settings2, Search, Star, X, Minus, Square, ArrowUpRight, ChevronRight, Check, Footprints, RotateCcw, Keyboard } from 'lucide-react';
import { dataset, playableSpecies, wildlifeSpecies, species, isRemovedSpeciesId } from './data';
import type { Species } from './data';
import { accentOf, dietOf } from './lib/ui';
import { SpeciesArtwork } from './components/SpeciesArtwork';
import { EmeraldBackground } from './components/EmeraldBackground';
import { watchWindowMotion } from './lib/window-motion';
import { SpeciesPage } from './components/SpeciesPage';
import { CompareView, TableView } from './components/AnalysisViews';
import { UpdateStatus } from './components/UpdateStatus';
import { APP_VERSION } from './lib/updates';
import { WindowPreferences } from './components/WindowPreferences';
import { MutationsView } from './components/MutationsView';
import { CombatArena } from './components/CombatArena';
import { SpeciesLibraryIcon, CompareSpeciesIcon, CombatArenaIcon, SpeciesTableIcon, MutationsIcon, AnimatedFlaskIcon, GatewayMapIcon } from './components/NavIcons';

const MapView=lazy(()=>import('./components/MapView').then(m=>({default:m.MapView})));
type View='library'|'species'|'compare'|'combat'|'table'|'mutations'|'map';
function stored<T>(key:string,fallback:T):T{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T:fallback;}catch{return fallback;}}
export default function App({introVisible=false}:{introVisible?:boolean}={}){
 const [view,setView]=useState<View>('library'),[selected,setSelected]=useState<Species>(playableSpecies[0]);
 const [favorites,setFavorites]=useState<string[]>(()=>{const saved=stored<unknown>('dinolab-favorites',[]);return Array.isArray(saved)?saved.filter((id):id is string=>typeof id==='string'&&!isRemovedSpeciesId(id)):[];});
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('All species'),[sidebarQuery,setSidebarQuery]=useState(''),[showSidebarWildlife,setShowSidebarWildlife]=useState(false);
 const [toast,setToast]=useState(''),[settings,setSettings]=useState(false),[reduceMotion,setReduceMotion]=useState(()=>stored('dinolab-reduce-motion',false));
 const [motionSuspended,setMotionSuspended]=useState(()=>typeof document!=='undefined'&&document.hidden);
 useEffect(()=>watchWindowMotion(setMotionSuspended),[]);
 const queryRef=useRef<HTMLInputElement>(null);const contentRef=useRef<HTMLElement>(null);const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const notify=(message:string)=>{setToast(message);if(toastTimer.current)clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3500);};
 const open=(s:Species)=>{setSelected(s);setView('species');contentRef.current?.scrollTo({top:0});};
 const toggleFavorite=(id:string)=>setFavorites(current=>current.includes(id)?current.filter(v=>v!==id):[...current,id]);
 useEffect(()=>{localStorage.setItem('dinolab-favorites',JSON.stringify(favorites));},[favorites]);
 useEffect(()=>{localStorage.setItem('dinolab-reduce-motion',JSON.stringify(reduceMotion));},[reduceMotion]);
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();setView('library');setTimeout(()=>queryRef.current?.focus(),0);}if(e.key==='Escape'){setSettings(false);setQuery('');}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[]);
 const windowAction=async(action:'minimize'|'toggleMaximize'|'close')=>{if('__TAURI_INTERNALS__' in window)await getCurrentWindow()[action]();};
 const nav=[{id:'library',label:'Species library',icon:SpeciesLibraryIcon},{id:'compare',label:'Compare species',icon:CompareSpeciesIcon},{id:'combat',label:'Combat Arena',icon:CombatArenaIcon},{id:'table',label:'Data table',icon:SpeciesTableIcon},{id:'mutations',label:'Mutations',icon:MutationsIcon},{id:'map',label:'Map',icon:GatewayMapIcon}] as const;
 const visible=playableSpecies.filter(s=>(s.name+' '+s.aliases.join(' ')).toLowerCase().includes(query.toLowerCase())&&(filter==='All species'||filter==='Favorites'&&favorites.includes(s.id)||dietOf(s)===filter));
 return <MotionConfig reducedMotion={reduceMotion?'always':'user'} transition={{duration:.2,ease:[.22,.61,.36,1]}}>
  <div className={`desktop-shell ${reduceMotion?'reduce-motion':''} ${motionSuspended||introVisible?'motion-suspended':''}`}>
   <header className="titlebar" data-tauri-drag-region="" onDoubleClick={()=>void windowAction('toggleMaximize')}><div className="titlebar-brand" data-tauri-drag-region=""><FlaskConical size={20}/><span>DINO LAB</span><span className="titlebar-separator"/>Species research centre</div><div className="window-controls"><button aria-label="Minimize" onClick={()=>void windowAction('minimize')}><Minus size={13}/></button><button aria-label="Maximize or restore" onClick={()=>void windowAction('toggleMaximize')}><Square size={11}/></button><button className="window-close" aria-label="Close window" title="Close window" onClick={()=>void windowAction('close')}><X size={15}/></button></div></header>
   <div className="app-body"><aside className="icon-rail"><button className="app-logo" aria-label="Dino Lab species library" onClick={()=>setView('library')}><AnimatedFlaskIcon size={33}/><span/></button><div className="rail-divider"/><nav>{nav.map(({id,label,icon:Icon})=><button className={`rail-button ${view===id||id==='library'&&view==='species'?'active':''}`} key={id} aria-label={label} title={label} onClick={()=>{setView(id);contentRef.current?.scrollTo({top:0});}}><Icon size={26}/><span className="nav-indicator"/></button>)}</nav><div className="rail-bottom"><UpdateStatus reduceMotion={reduceMotion}/><button className="rail-button" aria-label="Preferences" title="Preferences" onClick={()=>setSettings(true)}><Settings2 size={21}/></button><span className="rail-version">DL<br/>{APP_VERSION}</span></div></aside>
   {view==='species'&&<aside className="species-sidebar"><div className="sidebar-heading"><span>SPECIES</span><span>{playableSpecies.length}</span></div><div className="sidebar-search"><Search size={14}/><input aria-label="Find species in sidebar" placeholder="Find a species…" value={sidebarQuery} onChange={e=>setSidebarQuery(e.target.value)}/>{sidebarQuery&&<button aria-label="Clear sidebar search" onClick={()=>setSidebarQuery('')}><X size={12}/></button>}</div><div className="sidebar-species-list">{species.filter(s=>(s.kind==='playable'||showSidebarWildlife)&&(s.name+' '+s.aliases.join(' ')).toLowerCase().includes(sidebarQuery.toLowerCase())).map(s=><button className={`sidebar-species ${selected.id===s.id?'selected':''}`} key={s.id} onClick={()=>open(s)}><span className="species-list-dot" style={{background:accentOf(s)}}/><span>{s.name}</span>{favorites.includes(s.id)?<Star size={11} className="favorite-star"/>:s.kind==='wildlife'?<Footprints size={11}/>:selected.id===s.id?<ChevronRight size={13}/>:null}</button>)}</div><button className="sidebar-wildlife-toggle" onClick={()=>setShowSidebarWildlife(!showSidebarWildlife)}><Footprints size={13}/>{showSidebarWildlife?'Hide wildlife':'Show wildlife'}<span>{wildlifeSpecies.length}</span></button><div className="sidebar-footer"><span className="dot mint"/><div>Field database<strong>{playableSpecies.length} species · {wildlifeSpecies.length} wildlife</strong></div></div></aside>}
   <div className="research-stage"><EmeraldBackground reducedMotion={reduceMotion||motionSuspended||introVisible}/><main className="main-content" ref={contentRef}><AnimatePresence mode="wait" initial={false}><motion.div key={view==='species'?`species-${selected.id}`:view} initial={{opacity:0,y:reduceMotion?0:6}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduceMotion?0:-3}} transition={{duration:.16}}>
    {view==='library'&&<div className="library full-page"><div className="library-top"><div className="workspace-label"><span className="dot lime"/> THE ISLE: EVRIMA<span className="tag">RESEARCH EDITION</span></div><div className="snapshot-label" title={`Steam build ${dataset.buildId}`}><Database size={13}/> Game files · {dataset.patch}</div></div><div className="page-header library-header"><div><span className="eyebrow">EXPLORE THE ISLAND</span><h1>Species library<span className="heading-dot">.</span></h1><p>Choose a species. Understand every stage.</p></div></div>
     <div className="library-toolbar"><div className="library-filters">{['All species','Carnivore','Herbivore','Omnivore','Favorites'].map(f=><button key={f} className={filter===f?'selected':''} data-diet={['Carnivore','Herbivore','Omnivore'].includes(f)?f.toLowerCase():undefined} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==='Favorites'&&<Star size={13}/>} {f}{f==='All species'&&<span>{playableSpecies.length}</span>}</button>)}</div><label className="library-search"><Search size={16}/><input ref={queryRef} aria-label="Search species" placeholder="Search species…" value={query} onChange={e=>setQuery(e.target.value)}/>{query?<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>:<kbd>Ctrl K</kbd>}</label></div>
     <div className="species-gallery">{visible.map((s,i)=>(
      <motion.article className="species-card" key={s.id} style={{'--species-accent':accentOf(s)} as React.CSSProperties} initial={{opacity:0,y:reduceMotion?0:8}} animate={{opacity:1,y:0}} transition={{delay:reduceMotion?0:Math.min(i*.018,.22),duration:.25}}>
       <button className="species-card-main" onClick={()=>open(s)} aria-label={`Open ${s.name}`}>
        <div className="card-topline"><span data-diet={dietOf(s).toLowerCase()}>{dietOf(s)}</span><ArrowUpRight size={14}/></div>
        <div className="card-art"><SpeciesArtwork specimen={s} eager={i<10}/><span className="card-floor"/></div>
        <div className="card-bottom"><h2>{s.name}</h2></div>
       </button>
       <button className={`card-favorite ${favorites.includes(s.id)?'is-favorite':''}`} aria-label={`${favorites.includes(s.id)?'Unfavorite':'Favorite'} ${s.name}`} onClick={()=>toggleFavorite(s.id)}><Star size={13} fill={favorites.includes(s.id)?'currentColor':'none'}/></button>
      </motion.article>
     ))}</div>
     {!visible.length&&<div className="empty-state"><Search size={28}/><h2>{filter==='Favorites'?'Your favorites start here':'No species found'}</h2><p>{filter==='Favorites'?'Use the star on a species to keep it close.':'Try another name or clear your filters.'}</p><button className="btn" onClick={()=>{setQuery('');setFilter('All species');}}>Show all species</button></div>}

    </div>}
    {view==='species'&&<SpeciesPage key={selected.id} specimen={selected} onBack={()=>setView('library')} onSelect={open} favorite={favorites.includes(selected.id)} onFavorite={()=>toggleFavorite(selected.id)} onCompare={()=>{localStorage.setItem('dinolab-compare-add',selected.id);setView('compare');}}/>}
    {view==='compare'&&<CompareView onSelect={open} notify={notify}/>}
    {view==='combat'&&<CombatArena/>}
    {view==='table'&&<TableView onSelect={open} notify={notify}/>}
    {view==='mutations'&&<MutationsView/>}
    {view==='map'&&<Suspense fallback={<div className="full-page" role="status">Loading Gateway…</div>}><MapView/></Suspense>}
   </motion.div></AnimatePresence></main></div></div>
   <AnimatePresence>{toast&&<motion.div className="toast" role="status" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}><span><Check size={15}/></span>{toast}<button aria-label="Dismiss notification" onClick={()=>setToast('')}><X size={14}/></button></motion.div>}</AnimatePresence>
   {settings&&<div className="modal-backdrop" onClick={()=>setSettings(false)}><section className="modal preferences" role="dialog" aria-modal="true" aria-labelledby="preferences-title" onClick={e=>e.stopPropagation()}><div className="panel-heading"><h2 id="preferences-title"><Settings2 size={20}/> Preferences</h2><button className="btn-icon" aria-label="Close preferences" onClick={()=>setSettings(false)}><X size={18}/></button></div><WindowPreferences/><div className="preference-row"><div><strong>Reduced motion</strong><p>Use gentle fades and limit movement. System preferences are respected automatically.</p></div><input type="checkbox" aria-label="Reduced motion" checked={reduceMotion} onChange={e=>setReduceMotion(e.target.checked)}/></div><div className="preference-row"><div><strong>Keyboard navigation</strong><p>Search species with Ctrl K. Use Tab and Enter to navigate. Arrow keys adjust sliders.</p></div><Keyboard size={22}/></div><div className="preference-row"><div><strong>Local research workspace</strong><p>Favorites and comparison setups are saved on this device.</p></div><Database size={22}/></div><button className="btn" onClick={()=>{setFavorites([]);notify('Favorites cleared');}}><RotateCcw size={14}/> Clear favorites</button></section></div>}
  </div>
 </MotionConfig>;
}
