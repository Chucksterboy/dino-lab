import { moth, scratches, type Action, type Hunter } from './behaviour';
import { draw, place, rise as ramp, tile, type Context, type Matrix } from './portraitRig';

const tau=2*Math.PI;
type Scene=(time:number,phase:number,action:Action,head:Matrix,hand:Matrix)=>void;

function bark(width:number,height:number) {
  const sx=width/360, sy=height/190;
  const trunk=tile(Math.ceil(100*sx),Math.ceil(109*sy),-9*sx,79*sy,sx,sy);
  const ctx=trunk.ctx;
  // Split redwood stump with the exposed side under the long hooked fingers.
  const path=new Path2D('M-6 183 Q13 161 10 93 L16 97 19 85 24 94 32 89 37 97 44 91 47 102 61 95 65 108 Q73 168 88 180 L58 177 42 184 19 180Z');
  ctx.save();
  ctx.clip(path);
  const bark=ctx.createLinearGradient(6,140,75,130);
  bark.addColorStop(0,'#261d19');
  bark.addColorStop(.32,'#583b29');
  bark.addColorStop(.8,'#886142');
  bark.addColorStop(1,'#372317');
  ctx.fillStyle=bark;
  ctx.fillRect(-9,79,102,110);
  ctx.lineCap='round';
  for(let i=0;i<78;i++){
    const x=8+(i*17.43)%60, y=85+(i*13.79)%85, bend=(x-37)*.25;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x-4,y+8,x+4,y+17,x+bend,y+25+i%34);
    ctx.strokeStyle=i%3===0?'#d89a5b74':'#1a0f0c88';
    ctx.lineWidth=.65+(i%4)*.57;
    ctx.stroke();
  }
  for(let i=0;i<28;i++){
    ctx.beginPath();
    ctx.ellipse(12+(i*5.4)%42,92+(i*3.21)%12,2+i%5,1+i%2,-.52,0,tau);
    ctx.fillStyle=i%3?'#415327':'#899448';
    ctx.fill();
  }
  ctx.restore();
  return trunk;
}

function scatterBark(ctx:Context,x:number,y:number,u:number) {
  if(u<=0||u>=1)return;
  ctx.save();
  ctx.globalAlpha=.88*(1-u*u);
  for(let i=0;i<13;i++){
    const speed=12+((i*9)%29);
    const drift=1.1+Math.cos(i*5.7);
    const h=4*u*(1-u)*(6+((i*13)%17));
    ctx.beginPath();
    ctx.ellipse(x+speed*drift*u,y-h+31*u*u,1.8+(i%3),.8,u*i,0,tau);
    ctx.fillStyle='#e2b071';
    ctx.fill();
  }
  ctx.restore();
}

export function surroundings(ctx:Context,id:Hunter,source:HTMLImageElement,width:number,height:number):Scene {
  switch(id){
    case 'baryonyx':{
      const trunk=bark(width,height);
      return (t,_p,_a,_head,hand)=>{
        draw(ctx,trunk,[1,0,0,1,0,0]);
        const [x,y]=place(hand,[111,140]);
        for(const [i,at] of scratches.entries()){
          const progress=ramp(t,at,at+.21);
          if(progress<=0)continue;
          ctx.save();
          ctx.globalAlpha=(1-ramp(t,5.49,7.62))*.8;
          for(let j=0;j<3;j++){
            const start=46+3*i+4*j;
            ctx.beginPath();
            ctx.moveTo(start,109+i*3);
            ctx.quadraticCurveTo(start-3,109+i*3+16*progress,start+8*progress,109+i*3+34*progress);
            ctx.lineWidth=2;
            ctx.strokeStyle='#ce945c';
            ctx.stroke();
          }
          ctx.restore();
          scatterBark(ctx,Math.min(x,73),Math.min(140,y),(t-at)/.5);
        }
      };
    }
    case 'ceratosaurus':
      return (t,_p,_a,head)=>{
        const u=(t-4.91)/.66;
        if(u<=0||u>=1)return;
        const [x,y]=place(head,[340,35]);
        ctx.save();
        const fog=ctx.createRadialGradient(0,0,0,0,0,1);
        fog.addColorStop(0,'#f6f3d586');
        fog.addColorStop(1,'#e6f2e900');
        ctx.fillStyle=fog;
        ctx.globalAlpha=Math.sin(Math.PI*u);
        for(let i=0;i<3;i++){
          ctx.save();
          ctx.translate(x+u*(15+5*i),y+(12-i*11)*u);
          ctx.scale(4+11*u,2+8*u);
          ctx.fillRect(-1,-1,2,2);
          ctx.restore();
        }
        ctx.restore();
      };
    case 'dilophosaurus': {
      // A fleeting pair of depth-separated silhouettes evokes venom clones.
      const echo=tile(Math.ceil(width*.7),Math.ceil(height*.7),0,0,1,1);
      const c=echo.ctx;
      c.drawImage(source,0,0,echo.w,echo.h);
      c.globalCompositeOperation='source-atop';
      c.fillStyle='#659ba983';
      c.fillRect(0,0,echo.w,echo.h);
      return (t,_p,a)=>{
        if(!a.echo)return;
        ctx.save();
        for(const side of [-1,1]){
          const age=ramp(t,2.35+(side+1)*.27,4.83);
          const size=.54+.18*age;
          ctx.globalAlpha=.39*a.echo*Math.sin(Math.PI*age);
          const x=180+side*(24+48*age);
          ctx.drawImage(c.canvas,x-180*size,98-110*size-24*age,360*size,190*size);
        }
        ctx.restore();
      };
    }
    case 'troodon':
      return (_t,p)=>{
        const [x,y]=moth(p);
        const open=.14+.86*Math.abs(Math.sin(tau*14*p));
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(.34*Math.cos(tau*6*p));
        for(const side of [-1,1]){
          ctx.beginPath();
          ctx.ellipse(side*4*open,-2,5*open,2.4,-side*.6,0,tau);
          ctx.fillStyle='#e3c084e0';
          ctx.fill();
        }
        ctx.fillStyle='#77411f';
        ctx.fillRect(-.9,-2,1.8,5);
        ctx.restore();
      };
    default:return ()=>{};
  }
}
