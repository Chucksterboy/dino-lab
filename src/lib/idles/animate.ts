// All visible portraits share one clock. Keep the fractional remainder on
// high-refresh displays so 144 Hz and 165 Hz screens also get 30 updates/s.
const active = new Set<(step:number)=>void>();
const interval = 1000/30;
let frame=0, previous=0, next=0;

function tick(now:number){
  if(now+.5>=next){
    const elapsed=Math.min(70,Math.max(0,now-previous));
    previous=now;
    next=Math.max(next+interval,now+.5);
    for(const pose of active) pose(elapsed);
  }
  if(active.size) frame=requestAnimationFrame(tick);
}

export function animateIdle(pose:(step:number)=>void){
  active.add(pose);
  if(active.size===1){
    previous=performance.now();
    next=previous+interval;
    frame=requestAnimationFrame(tick);
  }
  return ()=>{
    active.delete(pose);
    if(!active.size) cancelAnimationFrame(frame);
  };
}
