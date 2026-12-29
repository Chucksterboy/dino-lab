import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { EmeraldBackground } from './EmeraldBackground';
import { ThemeScene } from './ThemeScene';
import { loadTheme, themeAttributes } from '../lib/themes';
import { watchWindowMotion } from '../lib/window-motion';

function savedReducedMotion():boolean{
 try{return JSON.parse(localStorage.getItem('dinolab-reduce-motion')??'false')===true;}
 catch{return false;}
}

export function StartupScreen({closing=false,error=false}:{closing?:boolean;error?:boolean}){
 const [reducedMotion]=useState(savedReducedMotion);
 const [theme]=useState(loadTheme);
 const [suspended,setSuspended]=useState(()=>typeof document!=='undefined'&&document.hidden);
 useEffect(()=>watchWindowMotion(setSuspended),[]);

 return <div {...themeAttributes(theme)} className={`startup startup-emerald ${closing?'startup-closing':''} ${reducedMotion?'reduce-motion':''} ${suspended?'motion-suspended':''}`} role="status">
  {theme ? <ThemeScene theme={theme} reducedMotion={reducedMotion||suspended} mode="startup"/> : <EmeraldBackground reducedMotion={reducedMotion||suspended}/>}
  <div className="startup-foreground">
   <div className="startup-orbit"><span/><span/><div className="startup-symbol"><FlaskConical size={46} strokeWidth={1.3}/></div></div>
   <h1 aria-label="Dino Lab">DINO<span>LAB</span></h1>
   <div className="startup-loading">{!error&&<span/>}{error?'Couldn’t load species data. Restart Dino Lab to try again.':'Loading…'}</div>
  </div>
 </div>;
}
