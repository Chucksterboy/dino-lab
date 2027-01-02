// One clock for all visible portraits. Keep the cycle length independent
// of refresh rate, and leave time for scrolling on slower machines.
const active = new Set<(step:number)=>void>();
const interval = 1000/60;
let frame=0, previous=0, next=0, paintTime=0, spacing=interval;

function tick(now:number){
  if(now+.5>=next){
    // Allow a 30 Hz tick to straddle a refresh without slowing the stride.
    const elapsed=Math.min(42,Math.max(0,now-previous));
    previous=now;
    const start=performance.now();
    for(const pose of active) pose(elapsed);
    // Average across several ticks so one slow frame won't change cadence.
    paintTime += (performance.now()-start-paintTime)*.1;
    if(paintTime>10) spacing=2*interval;
    else if(paintTime<6) spacing=interval;
    // Carry fractional refreshes forward, but skip missed ticks after a stall.
    next=(now-next>=spacing ? now : next)+spacing;
  }
  if(active.size) frame=requestAnimationFrame(tick);
}

export function animateIdle(pose:(step:number)=>void){
  active.add(pose);
  if(active.size===1){
    previous=performance.now();
    paintTime=0;
    spacing=interval;
    next=previous+interval;
    frame=requestAnimationFrame(tick);
  }
  return ()=>{
    active.delete(pose);
    if(!active.size) cancelAnimationFrame(frame);
  };
}
