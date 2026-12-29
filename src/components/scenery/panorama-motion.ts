import type { Theme } from '../../lib/themes';

type Context = CanvasRenderingContext2D;
type Motion = (ctx: Context, time: number) => void;
const tau = 2 * Math.PI;
const {sin, cos, abs, pow} = Math;
const fraction = (x: number) => x - Math.floor(x);
const seed = (i: number) => fraction(sin(i * 318.42 + 4.81) * 41657);
const fade = (p: number) => Math.max(0, Math.min(1, p * 6, (1 - p) * 6));

function oval(c: Context, x: number, y: number, rx: number, ry: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  c.fill();
}

function glow(c: Context, x: number, y: number, radius: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function glint(c: Context, x: number, y: number, r: number, color: string) {
  glow(c, x, y, r * 1.5, color + '88');
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 8; ++i) {
    const length = r * (i % 2 ? .12 : 1);
    c.lineTo(x + cos(i * tau / 8) * length, y + sin(i * tau / 8) * length * .67);
  }
  c.fill();
}

// A dragonfly hovering in front of the resin. Two pairs of veined wings beat out of phase.
function amber(c: Context, time: number) {
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const x = 1070 + 287 * i + 132 * sin(time * .72 + i * 1.67);
    const beam = c.createLinearGradient(x - 110, 0, x + 110, 79);
    beam.addColorStop(0,'#ffb42b00');
    beam.addColorStop(.55,'#ffb42b36');
    beam.addColorStop(.59,'#fff1bd44');
    beam.addColorStop(1,'#ffb42b00');
    c.fillStyle = beam;
    c.fillRect(500, 0, 1672, 724);
  }
  const facets = [[1041,169],[1215,331],[1455,460],[1743,109],[1831,290],[1115,508],[1454,284]];
  facets.forEach(([x, y],i) => glint(c,x,y,2 + 45*pow(.5+.5*sin(time*2.3+i*3.7),14),'#fff3ab'));
  c.restore();

  c.translate(812 + 177 * sin(time*.92) + 34 * cos(time*2.1), 241 + 68 * sin(time*1.6) + 13 * cos(time*3));
  c.rotate(-.22 + .23*sin(time*1.85));
  glow(c,0,0,128,'#ffb21959');
  for (const side of [-1,1]) {
    for (const fore of [0,1]) {
      c.save();
      c.rotate((fore ? .28 : -.24) + .1*sin(time*4));
      c.scale(fore ? .94 : 1.08, side * (.64 + .34 * sin(42*time - fore*1.2)));
      c.fillStyle = '#ffce696e';
      c.strokeStyle = '#ffe093';
      c.lineWidth = 2.3;
      c.beginPath();
      c.moveTo(0,0);
      c.bezierCurveTo(-40,-33,-43,-115,-22,-112);
      c.bezierCurveTo(-6,-108,5,-52,0,0);
      c.fill();
      c.stroke();
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(0,0);
      c.quadraticCurveTo(-22,-46,-22,-110);
      for (let j = 1; j < 7; j++) {
        c.moveTo(-j*2.9,-j*14);
        c.lineTo(-j*3.1-8,-j*14-16);
      }
      c.stroke();
      c.restore();
    }
  }
  for(let i=0;i<10;i++) {
    const x=-12-i*10;
    oval(c,x,2*sin(time*2+i*.22),6.3,4.8-i*.23,'#da8315');
    oval(c,x-1,2*sin(time*2+i*.22),5,3.7-i*.2,'#461b0b');
  }
  oval(c,1,0,17,10,'#ffe39e');
  oval(c,1,0,15,8,'#572912');
  for(const s of [-1,1]) oval(c,20,5*s,7,6,'#fda323');
}

function tide(c: Context, time: number) {
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let i=0;i<10;i++) {
    const x=935+i*110+45*sin(time*.9+i);
    const slant=235+105*sin(i*.45+time*.6);
    const ray=c.createLinearGradient(x,0,x-slant,478);
    ray.addColorStop(0,'#9dfffc66');
    ray.addColorStop(1,'#42fffd00');
    c.fillStyle=ray;
    c.beginPath();
    c.moveTo(x,0);
    c.lineTo(x+70,0);
    c.lineTo(x-slant+87,490);
    c.lineTo(x-slant-119,490);
    c.fill();
  }
  for(let i=0;i<15;i++) {
    const p=fraction(time*.48+seed(i));
    const x=825-198*p+14*sin(6*p+i*2.65),y=269-310*p;
    c.strokeStyle='#abffffa5';
    c.globalAlpha=fade(p);
    c.lineWidth=1.8;
    c.beginPath();c.arc(x,y,3+seed(i+14)*10,0,tau);c.stroke();
    oval(c,x-3,y-3,2,1.6,'#e7ffff');
  }
  c.restore();
  // School the fish in a loose wedge, with individually articulated tails.
  for(let i=0;i<12;i++){
    const phase=fraction(time*.108+.19*(i%3)+.57);
    const x=1830-1560*phase+(i%4)*76, y=152+57*sin(phase*8)+90*seed(i)+21*cos(i+time*2);
    const tail=sin(time*10+i*1.3)*12;
    c.save();
    c.translate(x,y);
    c.rotate(.19*cos(phase*7+i*.13));
    c.globalAlpha=fade(phase)*.93;
    const size=.55+.52*seed(i+16);
    c.scale(size,size);
    c.fillStyle='#01252b';
    c.strokeStyle='#62dcd7';
    c.lineWidth=1.5;
    c.beginPath();
    c.moveTo(-49,0); c.quadraticCurveTo(-28,-19,-11,-14);
    c.lineTo(7,-26);c.lineTo(5,-14);
    c.quadraticCurveTo(25,-10,35,-4);
    c.lineTo(64+tail,-19);c.lineTo(57+tail,1);c.lineTo(65+tail,18);c.lineTo(35,4);
    c.quadraticCurveTo(-17,30,-49,0);
    c.fill();c.stroke();
    oval(c,-32,-3,2.7,2.7,'#afffde');
    oval(c,-5,-4,18,1.8,'#41b1a4');
    c.restore();
  }
}

// Independent ballistic fountains above the volcano and a hot seam along the rock face.
function caldera(c: Context, time: number) {
  c.globalCompositeOperation='screen';
  glow(c,1853,154,173+74*sin(time*3.1),'#ff6313b3');
  for (let i=0;i<12;i++) {
    const p=fraction(time*.45+seed(i));
    c.globalAlpha=fade(p);
    glow(c,1855-186*p+sin(i+time)*33,142-214*p,48+74*p,'#ffac802a');
  }
  c.globalAlpha=1;
  const lava = [[1855,130],[1825,174],[1784,194],[1771,237],[1707,283],[1691,279],[1623,330]];
  c.strokeStyle='#ff9b47';
  c.lineWidth=5;
  c.lineCap='round';
  c.setLineDash([34,52,3,12]);
  c.lineDashOffset=-time*83;
  c.beginPath();
  lava.forEach(([x,y])=>c.lineTo(x,y));
  c.stroke();
  c.setLineDash([]);
  for(let i=0;i<74;i++) {
    const p=fraction(time*(.36+.4*seed(i+31))+seed(i));
    const speed=60+seed(i+221)*176;
    const drift=(seed(i+99)-.52)*664;
    const x=1852+drift*p, y=160-speed*4*p*(1-p)+95*p*p;
    c.globalAlpha=fade(p);
    c.strokeStyle=i%3?'#ff7729':'#ffe86d';
    c.lineWidth=2+3*seed(i+53);
    c.beginPath();
    c.moveTo(x-.023*drift,y-.023*((8*p-4)*speed+190*p));
    c.lineTo(x,y);c.stroke();
    if(i%4===0)glow(c,x,y,17,'#ff7004a8');
  }
  c.globalAlpha=1;
  for (let i=0;i<38;i++) {
    const p=fraction(time*.23+seed(i));
    const x=637+seed(i+21)*665+81*sin(time+i), y=565-p*620;
    glint(c,x,y,fade(p)*(3+seed(i+2)*9),'#ff9a35');
  }
}

function blueprint(c: Context, time: number) {
  c.save();
  c.translate(1496,323);
  c.rotate(time*.53);
  c.lineWidth=2;
  for(let n=0;n<96;n++) {
    const main=n%8===0;
    c.strokeStyle=main?'#b3f6ff':'#64d2ff96';
    c.beginPath();
    c.moveTo(main?355:365,0);c.lineTo(374,0);c.stroke();
    c.rotate(tau/96);
  }
  c.strokeStyle='#7ce4ffad';
  c.beginPath();c.arc(0,0,383,0,1.44);c.stroke();
  c.beginPath();c.arc(0,0,383,Math.PI,4.58);c.stroke();
  c.restore();
  const x=1462+372*sin(time*1.02);
  const shaft=c.createLinearGradient(x-133,0,x+133,0);
  shaft.addColorStop(0,'#58efff00');
  shaft.addColorStop(.49,'#58efff4a');
  shaft.addColorStop(.5,'#dcffffed');
  shaft.addColorStop(.51,'#58efff55');
  shaft.addColorStop(1,'#58efff00');
  c.fillStyle=shaft;
  c.fillRect(x-134,66,268,509);
  for(const [px,py] of [[1297,393],[1521,358],[1688,209],[1302,214]]) {
    const pulse=pow(Math.max(0,1-abs(x-px)/94),2);
    c.strokeStyle='#8cffff';
    c.lineWidth=2 + 2*pulse;
    c.beginPath();c.arc(px,py,8+pulse*19,0,tau);c.stroke();
    glow(c,px,py,5+61*pulse,'#97fffcd4');
  }
}

// A procession of three-toed prints stamped into the vacant margin of the page.
function journal(c: Context, time: number) {
  const step = (time*1.65+5)%13;
  for(let i=0;i<9;i++) {
    const age=step-i;
    if (age<0) continue;
    const pressure=Math.min(1,age*4);
    const bearing=-.65+i*.21;
    c.save();
    c.translate(390+104*i,375-173*sin(i*.37)+(i%2?23:-23));
    c.rotate(bearing+Math.PI*.47+(i%2?.14:-.14));
    c.scale(.81+pressure*.19,.81+pressure*.19);
    c.globalAlpha=pressure*Math.max(0,Math.min(.82,1-age/7,(13-step)*1.2));
    c.fillStyle='#684229';
    c.beginPath();
    c.moveTo(-14,30);
    c.bezierCurveTo(-14,16,-43,-4,-42,-31);
    c.quadraticCurveTo(-22,-22,-13,-5);
    c.quadraticCurveTo(-4,1,-8,-15);
    c.quadraticCurveTo(-11,-39,0,-58);
    c.quadraticCurveTo(11,-38,8,-13);
    c.quadraticCurveTo(6,2,14,-6);
    c.quadraticCurveTo(27,-25,43,-30);
    c.bezierCurveTo(40,-5,13,15,14,31);
    c.quadraticCurveTo(-3,51,-14,30);c.fill();
    c.clip();
    c.fillStyle='#fff2cc88';
    for(let k=1;k<56;k++)c.fillRect(seed(k)*76-38,seed(k+61)*91-52,seed(k+16)*4,2);
    c.restore();
  }
}

// Aurora curtains run above the mountains, with light travelling down the folds.
function aurora(c: Context, time: number) {
  c.globalCompositeOperation='screen';
  for(let f=0;f<2;f++) {
    const curtain=c.createLinearGradient(0,0,0,265);
    curtain.addColorStop(0,'#d4caff03');
    curtain.addColorStop(.65,f?'#5ee4ff9e':'#fa76ffab');
    curtain.addColorStop(1,'#629aff08');
    c.fillStyle=curtain;
    for(let j=0;j<176;j++){
      const x=314+j*6;
      const y=157+38*sin(x*.012+time*.83+f)+18*sin(x*.023-time*.52)+25*sin(time*.9+f);
      c.globalAlpha=(.4+.26*sin(j*.17+time*1.5)+.12*sin(j*.93))*fade(j/176);
      c.fillRect(x,0,6,y);
    }
  }
  c.globalAlpha=1;
  for (let i=0;i<4;i++) {
    const p=fraction(time/5.3+i*.25)*3.1;
    if(p>=1)continue;
    const x=1110-p*610+sin(i)*221, y=20+p*240;
    const trail=c.createLinearGradient(x,y,x+204,y-80);
    trail.addColorStop(0,'#fff8ff');
    trail.addColorStop(1,'#c9a8ff00');
    c.strokeStyle=trail;c.lineWidth=3;
    c.globalAlpha=fade(p);
    c.beginPath();c.moveTo(x,y);c.lineTo(x+204,y-80);c.stroke();
    glint(c,x,y,15,'#efffff');
  }
  c.globalAlpha=1;
  glow(c,1595,182,133+35*sin(time*1.73),'#d893ff40');
}

function canopy(c: Context, time: number) {
  c.save();
  c.globalCompositeOperation='screen';
  for(let i=0;i<8;i++) {
    const x=585+i*65+50*sin(time*(.64+i*.1)+i), y=320+120*cos(time*.84+i*12.7);
    glow(c,x,y,20+13*cos(time*2+i),'#ffff6fc3');
    oval(c,x,y,4,4,'#ffffbb');
  }
  c.restore();
  // The near and far wings rotate around the thorax at different phases.
  const x=865+164*sin(time*.88)+29*cos(time*2.94);
  const y=269+66*cos(time*1.77)+13*sin(time*2.06);
  c.save();
  c.translate(x,y);
  c.rotate(.38*sin(time*1.72)+.7);
  for (const sign of [-1,1]){
    c.save();
    c.scale(sign*(.62+.36*cos(time*14+sign*.23)),.88);
    c.fillStyle='#052027';c.strokeStyle='#c1ffca';c.lineWidth=1.8;
    c.beginPath();
    c.moveTo(0,0);c.bezierCurveTo(30,-70,110,-90,108,-65);
    c.bezierCurveTo(107,-38,91,-6,70,9);
    c.bezierCurveTo(79,76,13,66,0,9);c.fill();c.stroke();
    const wing=c.createLinearGradient(0,33,80,-43);
    wing.addColorStop(0,'#1c6faf');wing.addColorStop(.6,'#39eff6');wing.addColorStop(1,'#0c82ca');
    c.fillStyle=wing;
    c.beginPath();c.moveTo(7,0);c.quadraticCurveTo(46,-59,96,-67);c.quadraticCurveTo(77,2,57,3);c.fill();
    c.beginPath();c.moveTo(9,8);c.quadraticCurveTo(75,-5,51,40);c.quadraticCurveTo(30,58,9,8);c.fill();
    c.strokeStyle='#0b2936';c.lineWidth=2.2;
    for(let k=0;k<6;k++){
      c.beginPath();c.moveTo(6,3);c.lineTo(97-6*k,-68+14*k);c.stroke();
      oval(c,99-k*5,-57+12*k,2.6,2.6,'#caffe6');
    }
    c.restore();
  }
  oval(c,0,2,5,34,'#102625');
  oval(c,0,-28,6,6,'#192920');
  c.restore();
  glint(c,1418,215,7+7*sin(time*1.5),'#fff8b5');
}

function glacier(c: Context, time: number) {
  // Wind-carved streaks of snow and tumbling sixfold crystals in the foreground.
  c.strokeStyle='#ffffffa8';
  c.lineCap='round';
  for(let i=0;i<22;i++){
    const p=fraction(time*(.2+.47*seed(i+18))+seed(i));
    const x=2040-1730*p,y=105+seed(i+26)*447+21*sin(8*p+i);
    c.globalAlpha=fade(p);
    c.lineWidth=2+seed(i+9)*3;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+93,y-6,x+115+63*seed(i),y-25);c.stroke();
  }
  for(let i=1;i<=9;i++) {
    const p=fraction(time*(.103+.063*seed(i+2))+seed(i));
    c.save();
    c.globalAlpha=.88*fade(p);
    c.translate(635+seed(i+31)*1280-217*p+29*sin(9*p+i),p*722);
    c.rotate(time*.86+i);
    const size=.4+.78*seed(i);
    c.scale(size,size);
    c.beginPath();
    for(let j=0;j<6;j++){
      c.moveTo(0,0);c.lineTo(0,-31);
      c.moveTo(-8,-25);c.lineTo(0,-17);c.lineTo(8,-25);
      c.moveTo(-5,-12);c.lineTo(0,-8);c.lineTo(5,-12);
      c.rotate(tau/6);
    }
    c.strokeStyle='#5497c063';c.lineWidth=5;c.stroke();
    c.strokeStyle='#faffff';c.lineWidth=2.8;c.stroke();
    c.restore();
  }
}

// A translucent membrane closes across the eye, then retracts under the brow.
function predator(c: Context, time: number) {
  const x=1398+41*sin(time*1.38);
  const pulse=.5+.5*sin(time*2.4);
  c.save();
  c.beginPath();
  c.moveTo(1279,260);
  c.bezierCurveTo(1286,186,1451,202,1539,248);
  c.bezierCurveTo(1614,286,1659,371,1659,396);
  c.bezierCurveTo(1534,476,1266,446,1279,260);
  c.clip();
  c.globalCompositeOperation='screen';
  glow(c,1383,342,74+pulse*42,'#ff250b8a');
  glow(c,1541,316,82+pulse*38,'#e5140c97');
  glint(c,x,280+9*cos(time*1.38),14+21*pulse,'#ffefdd');
  c.globalCompositeOperation='source-over';
  const beat=(time+5)%6.78;
  const close=Math.max(0,Math.min(1,(beat-5.9)/.25,(6.63-beat)/.34));
  if(close>0){
    const front=1210+490*close;
    const skin=c.createLinearGradient(front-122,0,front+16,0);
    skin.addColorStop(0,'#110509fa');skin.addColorStop(.9,'#49151df2');skin.addColorStop(1,'#be3637');
    c.fillStyle=skin;c.beginPath();
    c.moveTo(1210,169);c.lineTo(front-78,169);
    c.quadraticCurveTo(front+83,304,front-48,470);
    c.lineTo(1210,470);c.fill();
  }
  c.restore();
  // Three independent slash marks. The leading point flashes before the cuts fade.
  const cycle=(time+1.1)%4.6;
  for(let j=0;j<3;j++) {
    const p=Math.max(0,Math.min(1,(cycle-j*.16)/.42));
    if(!p)continue;
    const sx=838+89*j,sy=159-16*j;
    c.globalAlpha=Math.min(1,(4.6-cycle)/2)*.87;
    const dx=sx-p*228,dy=sy+p*301;
    c.fillStyle='#da2935';
    c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(sx-69*p,sy+149*p,dx,dy);
    c.quadraticCurveTo(sx-117*p,sy+132*p,sx,sy);c.fill();
    glint(c,dx,dy,8+38*sin(p*Math.PI),'#ff927a');
  }
}

// Gliding pterosaurs. Each wing has an elbow and a long finger with a delayed downstroke.
function horizon(c: Context, time: number) {
  for(let i=0;i<6;i++) {
    const p=fraction(time*.078+seed(i)*.32+.22);
    const phase=time*(3.84+.67*seed(i))+i;
    const lift=sin(phase);
    const size=.5+seed(i+9)*.74;
    c.save();
    c.globalAlpha=.9*fade(p);
    c.translate(1960-1660*p,219+19*sin(time*.94+i)+64*seed(i+2)-lift*5);
    c.scale(size,size);
    c.rotate(-.14+.13*cos(time*.82+i));
    c.fillStyle='#492037';
    for(const side of [-1,1]){
      c.save();
      c.scale(side,1);
      const wrist=-14-24*lift,tip=-12-53*sin(phase-.52);
      c.beginPath();c.moveTo(0,2);
      c.quadraticCurveTo(22,wrist-9,37,wrist);
      c.quadraticCurveTo(67,wrist+(tip-wrist)*.72,96,tip);
      c.quadraticCurveTo(72,wrist+10,39,wrist+14);
      c.quadraticCurveTo(12,wrist+15,6,12);c.fill();
      c.restore();
    }
    c.beginPath();
    c.moveTo(-44,-3);c.lineTo(-18,-10);c.lineTo(-6,-19);c.lineTo(-11,-8);c.lineTo(1,-2);
    c.lineTo(16,11);c.lineTo(27,17);c.lineTo(3,13);c.lineTo(-16,-4);c.fill();
    c.restore();
  }
}

export const panoramaPaint = {
  amber, tide, caldera, blueprint, journal, aurora, canopy, glacier, predator, horizon,
} satisfies Record<Theme['id'], Motion>;
