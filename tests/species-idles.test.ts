import assert from 'node:assert/strict';
import test from 'node:test';
import { playableSpecies } from '../src/data/index.ts';
import { idleRigs } from '../src/lib/idles/index.ts';
import { carnotaurusPose } from '../src/lib/idles/carnotaurus.ts';
import { gallimimusPose } from '../src/lib/idles/gallimimus.ts';
import { pteranodonPose } from '../src/lib/idles/pteranodon.ts';
import { pouncePose } from '../src/lib/idles/pounce.ts';
import { animateIdle } from '../src/lib/idles/animate.ts';
import { anatomy } from '../src/lib/idles/anatomy.ts';
import { actions, type Hunter, type Step } from '../src/lib/idles/behaviour.ts';
import { hindPose } from '../src/lib/idles/hunters.ts';
import { place, turn, type Point } from '../src/lib/idles/portraitRig.ts';
import { rexGait, stridePose } from '../src/lib/idles/stridePose.ts';
import { dryo, dryoPose, pachy, pachyPose, tenonto, tenontoPose } from '../src/lib/idles/leapPose.ts';

test('every playable species has a dedicated portrait action', () => {
  assert.deepEqual(new Set(Object.keys(idleRigs)),new Set(playableSpecies.map(s=>s.id)));
  const setups=new Set();
  for (const [id,rig] of Object.entries(idleRigs)) {
    assert.ok(rig);
    assert.ok(rig.period>0 && Number.isFinite(rig.period), id);
    assert.equal(typeof rig.create,'function',id);
    assert.ok(!setups.has(rig.create),id);
    setups.add(rig.create);
  }
});

const distance = (a:Point,b:Point) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const close = (a:Point,b:Point) => assert.ok(distance(a,b)<1e-6, a+' versus '+b);

test('Pteranodon keeps the full standing portrait and flexes both wings without lifting its feet',()=>{
  const left:Point=[32,136], right:Point=[337,177], beak:Point=[80,165];
  let leftLift=0,rightLift=0,gape=0;
  for(let i=0;i<=680;i++){
    const pose=pteranodonPose(i/680);
    assert.deepEqual(pose.body,[1,0,0,1,0,0]);
    close(place(pose.far,[90,79]),[90,79]);
    close(place(pose.near,[208,103]),[208,103]);
    close(place(pose.tip,[278,68]),place(pose.near,[278,68]));
    close(place(pose.bill,[119,97]),[119,97]);
    const l=place(pose.far,left), r=place(pose.tip,right);
    assert.ok(l[0]>0 && r[0]<360 && l[1]<=left[1]+1e-6 && r[1]<=right[1]+1e-6);
    leftLift=Math.max(leftLift,left[1]-l[1]);
    rightLift=Math.max(rightLift,right[1]-r[1]);
    gape=Math.max(gape,distance(place(pose.bill,beak),beak));
    if(i===0||i===680){
      close(l,left);
      close(r,right);
      close(place(pose.bill,beak),beak);
    }
  }
  assert.ok(leftLift>2 && leftLift<7 && rightLift>6 && rightLift<14);
  assert.ok(gape>4 && gape<10);
});

test('Galli stays planted while its head and tail move gently through a seamless loop',()=>{
  const beak:Point = [60,22], tip:Point = [316,88];
  let headMotion = 0, tailMotion = 0;
  for (let i=0;i<=760;i++) {
    const pose = gallimimusPose(i/760);
    assert.deepEqual(pose.body,[1,0,0,1,0,0]);
    close(place(pose.neck,[82,55]),[82,55]);
    close(place(pose.head,[86,31]),place(pose.neck,[86,31]));
    close(place(pose.tail,[215,89]),[215,89]);
    close(place(pose.tip,[264,82]),place(pose.tail,[264,82]));
    headMotion = Math.max(headMotion,distance(place(pose.head,beak),beak));
    tailMotion = Math.max(tailMotion,distance(place(pose.tip,tip),tip));
  }
  assert.ok(headMotion>1 && headMotion<6);
  assert.ok(tailMotion>2 && tailMotion<7);
  const start = gallimimusPose(0), end = gallimimusPose(1);
  close(place(start.head,beak),place(end.head,beak));
  close(place(start.tip,tip),place(end.tip,tip));
});

test('trot, hop, ram and kick preserve limb lengths through the loop',()=>{
  const rexPose=(phase:number)=>stridePose(rexGait,phase);
  for(const [rig,pose] of [[rexGait,rexPose],[dryo,dryoPose],[pachy,pachyPose],[tenonto,tenontoPose]] as const){
    for(const side of ['near','far'] as const){
      for(const joint of ['hip','knee','hock','ankle'] as const) close(pose(0)[side][joint],pose(1)[side][joint]);
      for(let i=0;i<360;i++){
        const {hip,knee,hock,ankle}=pose(i/360)[side];
        assert.ok(Math.abs(distance(hip,knee)-rig.femur)<1e-6);
        assert.ok(Math.abs(distance(knee,hock)-rig.shin)<1e-6);
        assert.ok(Math.abs(distance(hock,ankle)-rig.metatarsus)<1e-6);
      }
    }
  }
});

test('Rex keeps five strides in its slower eight-second walk',()=>{
  const strides = stridePose(rexGait,1).roll/(2*Math.PI);
  assert.equal(strides,5);
  assert.equal(idleRigs.tyrannosaurus?.period,8);
});

test('Carno holds the original stance with a small head tilt at a fixed pivot',()=>{
  const horn:Point=[18,16], muzzle:Point=[20,52];
  let peak=0;
  for(let i=0;i<=840;i++){
    const {body,head}=carnotaurusPose(i/840);
    assert.deepEqual(body,[1,0,0,1,0,0]);
    close(place(head,[72,57]),[72,57]);
    assert.ok(Math.abs(distance(place(head,horn),place(head,muzzle))-distance(horn,muzzle))<1e-6);
    peak=Math.max(peak,Math.abs(Math.atan2(head[1],head[0])*180/Math.PI));
  }
  assert.ok(peak>1 && peak<2);
  close(place(carnotaurusPose(0).head,horn),horn);
  close(place(carnotaurusPose(1).head,horn),horn);
});

test('Carno moves slowly through the entire loop including the repeat point',()=>{
  const frames=Math.round(60*idleRigs.carnotaurus.period);
  const horn=(i:number)=>place(carnotaurusPose((i+frames)%frames/frames).head,[18,16]);
  for(let i=0;i<frames;i++){
    const before=horn(i-1),current=horn(i),after=horn(i+1);
    assert.ok(distance(current,after)<.08,'sudden head movement');
    assert.ok(Math.hypot(before[0]+after[0]-2*current[0],before[1]+after[1]-2*current[1])<.003,
      'abrupt change in direction');
  }
});

test('hunter legs stay connected and land at their individual targets',()=>{
  for(const id of Object.keys(actions) as Hunter[]){
    const rig=anatomy[id];
    const direction=id==='ceratosaurus'||id==='troodon'?-1:1;
    const sample=(phase:number)=>actions[id](phase*idleRigs[id]!.period,phase);
    for (const key of ['x','y','pitch','neck','near','far','tail','tip','jaw','turn'] as const){
      assert.ok(Math.abs(sample(0)[key]-sample(1)[key])<1e-6,id+' '+key);
    }
    for(let i=0;i<=360;i++){
      const a=sample(i/360);
      const torso=turn([1,0,0,1,a.x,a.y],rig.pivot,a.pitch);
      for(const [index,leg] of rig.legs.entries()){
        const target:Step=(index?a.right:a.left)??[0,0,0];
        const {upper,lower,toes}=hindPose(leg,torso,direction,target);
        close(place(upper,leg.root),place(torso,leg.root));
        close(place(upper,leg.hock),place(lower,leg.hock));
        close(place(lower,leg.ankle),place(toes,leg.ankle));
        close(place(toes,leg.ankle),[leg.ankle[0]+target[0],leg.ankle[1]-target[1]]);
        // Even during a lifted step the joint caps must not run into
        // each other and consume the exposed length of the lower leg.
        const span=distance(place(lower,leg.hock),place(lower,leg.ankle));
        assert.ok(span>leg.radii[0]+leg.radii[1],id+' lower leg collapsed');
        assert.ok(place(lower,leg.ankle)[1]-place(lower,leg.hock)[1]>leg.radii[1],
          id+' ankle folded up against the hock');
      }
    }
  }
});

test('Omniraptor plants each foot smoothly while the body follows its own arc',()=>{
  const seconds=idleRigs.omniraptor.period;
  for(const [side,offset,toes,sole] of [
    ['front',0,[734,824],868],['back',.046,[568,801],839],
  ] as const){
    const leg=(t:number)=>pouncePose(t/seconds)[side];
    const start=2.1-offset,end=2.75-offset;
    for(const time of [start,end]){
      close(leg(time).target,[...toes]);
      // A toe should come to rest, even with the pelvis still in motion.
      for(const dt of [-.0001,.0001]) assert.ok(distance(leg(time+dt).target,[...toes])<.001);
    }
    const peak=leg((start+end)/2).lift;
    assert.ok(peak>200 && peak<280);
    for(let i=0;i<=570;i++){
      const foot=leg(i*seconds/570);
      close(place(foot.foot,[...toes]),foot.target);
      close(place(foot.shank,[...toes]),foot.target);
      assert.ok(place(foot.foot,[toes[0]-100,sole])[1]<=sole+1e-6);
      if(i*seconds/570<start || i*seconds/570>end) close(foot.target,[...toes]);
    }
  }
});

test('landings, recoil and kick recovery have no abrupt changes in velocity',()=>{
  for(const [id,pose,events] of [
    ['dryosaurus',dryoPose,[.2,.337,.5,.65]],
    ['pachycephalosaurus',pachyPose,[.381,.446]],
    ['tenontosaurus',tenontoPose,[.294,.355,.393,.493]],
  ] as const){
    const dt=1e-5;
    for(const t of events){
      const prev=pose(t-dt), current=pose(t), next=pose(t+dt);
      for(const side of ['near','far'] as const){
        for(const joint of ['hip','knee','hock','ankle'] as const){
          const a=prev[side][joint],b=current[side][joint],c=next[side][joint];
          const change=Math.hypot(c[0]+a[0]-2*b[0],c[1]+a[1]-2*b[1]);
          assert.ok(change/(dt*idleRigs[id].period)<2,[id,t,side,joint].join(' '));
        }
      }
    }
  }
  for(let i=0;i<=1000;i++){
    const t=i/1000;
    for(const pose of [dryoPose,pachyPose]){
      const {near,far}=pose(t);
      if(pose===dryoPose && ((t>.2 && t<.337)||(t>.5 && t<.65)))continue;
      assert.ok(Math.min(near.lift,far.lift)<1e-6,'both feet lifted outside a hop');
    }
  }
});

test('the shared portrait clock keeps pace on different displays and skips missed frames',t=>{
  const frames=new Map<number,FrameRequestCallback>();
  let id=0, now=0;
  const request=globalThis.requestAnimationFrame,cancel=globalThis.cancelAnimationFrame;
  t.after(()=>{
    if(request) globalThis.requestAnimationFrame=request;
    else Reflect.deleteProperty(globalThis,'requestAnimationFrame');
    if(cancel) globalThis.cancelAnimationFrame=cancel;
    else Reflect.deleteProperty(globalThis,'cancelAnimationFrame');
  });
  t.mock.method(performance,'now',()=>now);
  globalThis.requestAnimationFrame=callback=>{frames.set(++id,callback);return id;};
  globalThis.cancelAnimationFrame=key=>{frames.delete(key);};
  const tick=(time:number)=>{
    assert.equal(frames.size,1);
    const [key,callback]=frames.entries().next().value!;
    frames.delete(key);
    now=time;
    callback(time);
  };
  for(const hz of [60,120,144,165]){
    now=0;
    const steps:number[]=[];
    const stop=animateIdle(ms=>steps.push(ms));
    const other=animateIdle(()=>{});
    for(let i=1;i<=hz;i++)tick(i*1000/hz);
    assert.equal(steps.length,60);
    assert.ok(Math.abs(steps.reduce((a,b)=>a+b,0)-1000)<1e-5);
    other();
    tick(6000);
    assert.ok(steps.at(-1)!<=42);
    tick(6001);
    assert.equal(steps.length,61);
    stop();
    assert.equal(frames.size,0);
  }
  let work=14, count=0;
  now=0;
  const stop=animateIdle(()=>{count++;now+=work;});
  for(let i=1;i<=60;i++)tick(i*1000/60);
  count=0;
  for(let i=61;i<=120;i++)tick(i*1000/60);
  assert.equal(count,30);
  work=0;
  for(let i=121;i<=180;i++)tick(i*1000/60);
  count=0;
  for(let i=181;i<=240;i++)tick(i*1000/60);
  assert.equal(count,60);
  stop();
  assert.equal(frames.size,0);
});
