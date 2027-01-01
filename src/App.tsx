import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { FlaskConical, Database, Settings2, Search, Star, X, Minus, Square, ChevronRight, Check, Footprints, RotateCcw, Keyboard, Heart } from 'lucide-react';
import { dataset, playableSpecies, wildlifeSpecies, species, isRemovedSpeciesId } from './data';
import { PageContext, useNavigation } from './lib/navigation';
import { accentOf, dietOf } from './lib/ui';
import { SpeciesArtwork } from './components/SpeciesArtwork';
import { EmeraldBackground } from './components/EmeraldBackground';
import { ThemeScene } from './components/ThemeScene';
import { PaletteIcon, ThemesView } from './components/ThemesView';
import { loadTheme, saveTheme, themeAttributes, type Theme } from './lib/themes';
import { watchWindowMotion } from './lib/window-motion';
import { SpeciesPage } from './components/SpeciesPage';
import { CompareView, TableView } from './components/AnalysisViews';
import { UpdateStatus } from './components/UpdateStatus';
import { WindowPreferences } from './components/WindowPreferences';
import { MutationsView } from './components/MutationsView';
import { CombatArena } from './components/CombatArena';
import { NightMode, useNightPreferences } from './components/NightMode';
import { keyLabel, loadKeybinds, useAppKeys } from './lib/keybinds';
import { KeybindSettings } from './components/KeybindSettings';
import { PatchNotes } from './components/PatchNotes';
import { NightModeIcon, PatchNotesIcon } from './components/NavIcons';
import { SpeciesLibraryIcon, CompareSpeciesIcon, CombatArenaIcon, SpeciesTableIcon, MutationsIcon, AnimatedFlaskIcon, GatewayMapIcon } from './components/NavIcons';

const MapView=lazy(()=>import('./components/MapView').then(m=>({default:m.MapView})));
function stored<T>(key:string,fallback:T):T{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T:fallback;}catch{return fallback;}}
export default function App({introVisible=false}:{introVisible?:boolean}={}){
 const {destination, key, context, pageRef, setView, open, move} = useNavigation();
 const {view} = destination;
 const [theme, setTheme] = useState(loadTheme);
 const [bindings,setBindings] = useState(loadKeybinds);
 const [showKeys,setShowKeys] = useState(false);
 const night = useNightPreferences();
 const selected = destination.view==='species' ? destination.specimen : playableSpecies[0];
 const [favorites,setFavorites]=useState<string[]>(()=>{const saved=stored<unknown>('dinolab-favorites',[]);return Array.isArray(saved)?saved.filter((id):id is string=>typeof id==='string'&&!isRemovedSpeciesId(id)):[];});
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('All species'),[sidebarQuery,setSidebarQuery]=useState(''),[showSidebarWildlife,setShowSidebarWildlife]=useState(false);
 const [toast,setToast]=useState(''),[settings,setSettings]=useState(false),[reduceMotion,setReduceMotion]=useState(()=>stored('dinolab-reduce-motion',false));
 const [motionSuspended,setMotionSuspended]=useState(()=>typeof document!=='undefined'&&document.hidden);
 useEffect(()=>watchWindowMotion(setMotionSuspended),[]);
 const queryRef=useRef<HTMLInputElement>(null);const focusSearch=useRef(false);const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const notify=(message:string)=>{setToast(message);if(toastTimer.current)clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3500);};
 const selectTheme = (next: Theme | null) => {
  setTheme(next);
  if (!saveTheme(next)) notify('Couldn’t save this theme for next time.');
 };
 const pauseScene = reduceMotion || motionSuspended || introVisible;
 const toggleFavorite=(id:string)=>setFavorites(current=>current.includes(id)?current.filter(v=>v!==id):[...current,id]);
 useEffect(()=>{localStorage.setItem('dinolab-favorites',JSON.stringify(favorites));},[favorites]);
 useEffect(()=>{localStorage.setItem('dinolab-reduce-motion',JSON.stringify(reduceMotion));},[reduceMotion]);
 useAppKeys(bindings,move,()=>{
  if(view==='library' && queryRef.current){queryRef.current.focus();queryRef.current.select();return;}
  focusSearch.current=true;
  setView('library');
 },()=>setQuery(''));
 useEffect(()=>{if(view!=='library')focusSearch.current=false;},[view]);
 const windowAction=async(action:'minimize'|'toggleMaximize'|'close')=>{if('__TAURI_INTERNALS__' in window)await getCurrentWindow()[action]();};
 const nav=[{id:'library',label:'Species library',icon:SpeciesLibraryIcon},{id:'compare',label:'Compare species',icon:CompareSpeciesIcon},{id:'combat',label:'Combat Arena',icon:CombatArenaIcon},{id:'table',label:'Data table',icon:SpeciesTableIcon},{id:'mutations',label:'Mutations',icon:MutationsIcon},{id:'map',label:'Map',icon:GatewayMapIcon},{id:'night',label:'Night mode',icon:NightModeIcon}] as const;
 const noFavorites=filter==='Favorites'&&!playableSpecies.some(s=>favorites.includes(s.id));
 const visible=playableSpecies.filter(s=>(s.name+' '+s.aliases.join(' ')).toLowerCase().includes(query.toLowerCase())&&(filter==='All species'||filter==='Favorites'&&favorites.includes(s.id)||dietOf(s)===filter));
 return <MotionConfig reducedMotion={reduceMotion?'always':'user'} transition={{duration:.2,ease:[.22,.61,.36,1]}}>
  <div {...themeAttributes(theme)} className={`desktop-shell ${reduceMotion?'reduce-motion':''} ${motionSuspended||introVisible?'motion-suspended':''}`}>
   <header className="titlebar" data-tauri-drag-region="" onDoubleClick={()=>void windowAction('toggleMaximize')}>
    <div className="titlebar-brand" data-tauri-drag-region="">
     <FlaskConical size={20}/><span>DINO LAB</span>
     <button className="title-theme" aria-label="Themes" title="Themes" aria-pressed={view==='themes'} disabled={settings}
       onDoubleClick={event=>event.stopPropagation()} onClick={()=>view==='themes'?move(-1):setView('themes')}>
      <PaletteIcon/>
     </button>
    </div>
    <div className="window-controls"><button aria-label="Minimize" onClick={()=>void windowAction('minimize')}><Minus size={13}/></button><button aria-label="Maximize or restore" onClick={()=>void windowAction('toggleMaximize')}><Square size={11}/></button><button className="window-close" aria-label="Close window" title="Close window" onClick={()=>void windowAction('close')}><X size={15}/></button></div>
   </header>
   <div className="app-body" inert={settings}><aside className="icon-rail"><button className="app-logo" aria-label="Dino Lab species library" onClick={()=>setView('library')}><AnimatedFlaskIcon size={33}/><span/></button><div className="rail-divider"/><nav>{nav.map(({id,label,icon:Icon})=><button className={`rail-button ${view===id||id==='library'&&view==='species'?'active':''}`} key={id} aria-label={label} title={label} onClick={()=>setView(id)}><Icon size={26}/><span className="nav-indicator"/></button>)}</nav><div className="rail-bottom">
    <button className={view==='patches'?'rail-button active':'rail-button'} aria-label="Patch notes" title="Patch notes" aria-pressed={view==='patches'} onClick={()=>setView('patches')}><PatchNotesIcon size={27}/><span className="nav-indicator"/></button>
    <UpdateStatus reduceMotion={reduceMotion} theme={theme}/>
    <button className="rail-button" aria-label="Preferences" title="Preferences" onClick={()=>{setShowKeys(false);setSettings(true);}}><Settings2 size={21}/></button>
    <a className="rail-support" href="https://ko-fi.com/chucksterboy" target="_blank" rel="noopener noreferrer" title="Open Ko-fi in your browser"
      onClick={event=>{
       if(!isTauri())return;
       event.preventDefault();
       const url=event.currentTarget.href;
       void invoke('open_support_page').catch(()=>notify(`Couldn’t open Ko-fi. Visit ${url} in your browser.`));
      }}>
     <Heart aria-hidden="true" size={21} strokeWidth={1.8} fill="currentColor"/>
     <span>Support me</span>
    </a>
   </div></aside>
   {view==='species'&&<aside className="species-sidebar"><div className="sidebar-search"><Search size={14}/><input aria-label="Find species in sidebar" placeholder="Search species…" value={sidebarQuery} onChange={e=>setSidebarQuery(e.target.value)}/>{sidebarQuery&&<button aria-label="Clear sidebar search" onClick={()=>setSidebarQuery('')}><X size={12}/></button>}</div><div className="sidebar-species-list">{species.filter(s=>(s.kind==='playable'||showSidebarWildlife)&&(s.name+' '+s.aliases.join(' ')).toLowerCase().includes(sidebarQuery.toLowerCase())).map(s=><button className={`sidebar-species ${selected.id===s.id?'selected':''}`} key={s.id} onClick={()=>open(s)}><span className="species-list-dot" style={{background:accentOf(s)}}/><span>{s.name}</span>{favorites.includes(s.id)?<Star size={11} className="favorite-star"/>:s.kind==='wildlife'?<Footprints size={11}/>:selected.id===s.id?<ChevronRight size={13}/>:null}</button>)}</div><button className="sidebar-wildlife-toggle" onClick={()=>setShowSidebarWildlife(!showSidebarWildlife)}><Footprints size={13}/>{showSidebarWildlife?'Hide wildlife':'Show wildlife'}<span>{wildlifeSpecies.length}</span></button></aside>}
   <div className="research-stage">
    {theme ? <ThemeScene theme={theme} reducedMotion={pauseScene} mode={view==='library'||view==='themes'?view:'page'}/> : <EmeraldBackground reducedMotion={pauseScene}/>}
    <main className="main-content"><AnimatePresence mode="wait" initial={false}><motion.div key={key} ref={pageRef} initial={{opacity:0,y:reduceMotion?0:6}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduceMotion?0:-3}} transition={{duration:.16}}>
    <PageContext.Provider value={context}>
    {view==='themes'&&<ThemesView active={theme} reducedMotion={pauseScene} onSelect={selectTheme} onBack={()=>move(-1)}/>}
    {view==='library'&&<div className="library full-page"><header className="page-header library-header"><h1>Species library</h1></header>
     <div className="library-toolbar"><div className="library-filters">{['All species','Carnivore','Herbivore','Omnivore','Favorites'].map(f=><button key={f} className={filter===f?'selected':''} data-diet={['Carnivore','Herbivore','Omnivore'].includes(f)?f.toLowerCase():undefined} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==='Favorites'&&<Star size={13}/>} {f}{f==='All species'&&<span>{playableSpecies.length}</span>}</button>)}</div><label className="library-search"><Search size={16}/><input ref={node=>{queryRef.current=node;if(node&&focusSearch.current){node.focus();focusSearch.current=false;}}} aria-label="Search species" placeholder="Search species…" value={query} onChange={e=>setQuery(e.target.value)}/>{query?<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>:<kbd>{keyLabel(bindings.search)}</kbd>}</label></div>
     <div className="species-gallery">{visible.map((s,i)=>(
      <motion.article className="species-card" key={s.id} style={{'--species-accent':accentOf(s)} as React.CSSProperties} initial={{opacity:0,y:reduceMotion?0:8}} animate={{opacity:1,y:0}} transition={{delay:reduceMotion?0:Math.min(i*.018,.22),duration:.25}}>
       <button className="species-card-main" onClick={()=>open(s)} aria-label={`Open ${s.name}`}>
        <div className="card-topline"><span data-diet={dietOf(s).toLowerCase()}>{dietOf(s)}</span></div>
        <div className="card-art"><SpeciesArtwork specimen={s} eager={i<10}/><span className="card-floor"/></div>
        <div className="card-bottom"><h2>{s.name}</h2></div>
       </button>
       <button className={`card-favorite ${favorites.includes(s.id)?'is-favorite':''}`} aria-label={`${favorites.includes(s.id)?'Unfavorite':'Favorite'} ${s.name}`} onClick={()=>toggleFavorite(s.id)}><Star size={13} fill={favorites.includes(s.id)?'currentColor':'none'}/></button>
      </motion.article>
     ))}</div>
     {!visible.length&&<div className="empty-state"><Search size={28}/><h2>{noFavorites?'No favorites yet':'No matching species'}</h2>{noFavorites&&<p>Click the star on a species to save it here.</p>}<button className="btn" onClick={()=>{setQuery('');setFilter('All species');}}>Show all species</button></div>}

    </div>}
    {view==='species'&&<SpeciesPage key={selected.id} specimen={selected} onBack={()=>setView('library')} onSelect={open} favorite={favorites.includes(selected.id)} onFavorite={()=>toggleFavorite(selected.id)} onCompare={()=>{localStorage.setItem('dinolab-compare-add',selected.id);setView('compare');}}/>}
    {view==='compare'&&<CompareView onSelect={open} notify={notify}/>}
    {view==='combat'&&<CombatArena/>}
    {view==='table'&&<TableView onSelect={open} notify={notify}/>}
    {view==='mutations'&&<MutationsView/>}
    {view==='night'&&<NightMode night={night}/>}
    {view==='patches'&&<PatchNotes onSelect={open} onMap={()=>setView('map')}/>}
    {view==='map'&&<Suspense fallback={<div className="full-page" role="status">Loading Gateway…</div>}><MapView bindings={bindings}/></Suspense>}
    </PageContext.Provider>
   </motion.div></AnimatePresence></main></div></div>
   <AnimatePresence>{toast&&<motion.div className="toast" role="status" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}><span><Check size={15}/></span>{toast}<button aria-label="Dismiss notification" onClick={()=>setToast('')}><X size={14}/></button></motion.div>}</AnimatePresence>
   {settings&&<div className="modal-backdrop" onClick={()=>setSettings(false)}>
    <section className="modal preferences" role="dialog" aria-modal="true" aria-labelledby="preferences-title" onClick={e=>e.stopPropagation()}>
     <div className="panel-heading">
      <h2 id="preferences-title"><Settings2 size={20}/> Preferences</h2>
      <button autoFocus className="btn-icon" aria-label="Close preferences" data-history-dismiss onClick={()=>setSettings(false)}><X size={18}/></button>
     </div>
     <div className="segmented preference-tabs" role="group" aria-label="Preferences section">
      <button aria-pressed={!showKeys} className={!showKeys?'active':''} onClick={()=>setShowKeys(false)}>General</button>
      <button aria-pressed={showKeys} className={showKeys?'active':''} onClick={()=>setShowKeys(true)}><Keyboard size={15}/> Keybinds</button>
     </div>
     <div className="preferences-body" key={showKeys?'keys':'general'}>
      {showKeys?<KeybindSettings bindings={bindings} onChange={setBindings} night={night}/>:<>
       <WindowPreferences/>
       <div className="preference-row"><div><strong>Reduced motion</strong><p>Pause animations. Dino Lab also follows your system settings.</p></div><input type="checkbox" aria-label="Reduced motion" checked={reduceMotion} onChange={e=>setReduceMotion(e.target.checked)}/></div>
       <div className="preference-row"><div><strong>The Isle: EVRIMA {dataset.patch}</strong><p>Steam build {dataset.buildId}</p></div><Database size={22}/></div>
       <div className="preference-row"><p>Favorites and comparisons are saved on this device.</p><button className="btn" disabled={!favorites.length} onClick={()=>{setFavorites([]);notify('Favorites cleared');}}><RotateCcw size={14}/> Clear favorites</button></div>
      </>}
     </div>
    </section>
   </div>}
  </div>
 </MotionConfig>;
}
