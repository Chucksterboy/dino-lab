import assert from 'node:assert/strict';
import test from 'node:test';
import { playableSpecies } from '../src/data/index.ts';
import { idleRigs } from '../src/lib/idles/index.ts';
import { gallimimusPose } from '../src/lib/idles/gallimimus.ts';
import { pteranodonPose } from '../src/lib/idles/pteranodon.ts';
import { anatomy } from '../src/lib/idles/anatomy.ts';
import { actions, type Hunter, type Step } from '../src/lib/idles/behaviour.ts';
import { hindPose } from '../src/lib/idles/hunters.ts';
import { place, turn, type Point } from '../src/lib/idles/portraitRig.ts';
import { strideGait, stridePose } from '../src/lib/idles/stridePose.ts';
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

test('trot, walk, hop, ram and kick preserve limb lengths through the loop',()=>{
  const gaits = ['tyrannosaurus','carnotaurus'].map(id=>{
    const gait=strideGait(id);
    return [gait,(p:number)=>stridePose(gait,p)] as const;
  });
  for(const [rig,pose] of [...gaits,[dryo,dryoPose],[pachy,pachyPose],[tenonto,tenontoPose]] as const){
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
  const gait = strideGait('tyrannosaurus');
  const strides = stridePose(gait,1).roll/(2*Math.PI);
  assert.equal(strides,5);
  assert.equal(idleRigs.tyrannosaurus?.period,8);
});

test('Carno walks on its toes, with a forward knee and a trailing hock',()=>{
  const gait = strideGait('carnotaurus');
  const dx = gait.toe[0]-gait.soleOrigin[0], dy = gait.toe[1]-gait.soleOrigin[1];
  let doubleSupport = false, leftPlant = false, rightPlant = false;
  for (let i=0;i<1800;i++) {
    const {near,far} = stridePose(gait,i/1800);
    doubleSupport ||= near.lift===0 && far.lift===0;
    leftPlant ||= near.lift===0 && far.lift>0;
    rightPlant ||= far.lift===0 && near.lift>0;
    assert.ok(near.lift===0 || far.lift===0, 'Carno left the ground');
    for (const {hip,knee,hock,ankle,pitch,ground,lift} of [near,far]) {
      assert.ok(knee[0]<hip[0] && knee[0]<hock[0] && ankle[0]<hock[0],'Carno joint direction');
      assert.ok(hip[1]<knee[1] && knee[1]<hock[1] && hock[1]<ankle[1],'Carno leg folded over');
      const toeHeight = ankle[1]+dx*Math.sin(pitch)+dy*Math.cos(pitch);
      assert.ok(Math.abs(toeHeight-ground+lift)<1e-6,'Carno ground contact');
    }
  }
  assert.ok(leftPlant && rightPlant && doubleSupport,'Carno incomplete stride');
});

test('Carno walks at a constant slow pace with the near thigh anchored to the torso',()=>{
  const gait = strideGait('carnotaurus');
  const strideCount = stridePose(gait,1).roll/(2*Math.PI);
  assert.ok(idleRigs.carnotaurus!.period/strideCount>1.6);
  let foremost = Infinity, rearmost = -Infinity;
  for (let i=0;i<1800;i++) {
    const {near,x,y,pitch,roll} = stridePose(gait,i/1800);
    assert.ok(Math.abs(roll - 2*Math.PI*strideCount*i/1800)<1e-6, 'Carno changed pace');
    assert.ok(Math.abs(pitch)<3*Math.PI/180, 'Carno leant into a charge');
    close(near.hip,[x,y]);
    // Project the kneecap back into the unrotated portrait, so a head dip
    // cannot masquerade as motion of the thigh relative to the flank.
    const dx = near.knee[0]-x, dy = near.knee[1]-y;
    const kx = gait.hip[0] + dx*Math.cos(pitch) + dy*Math.sin(pitch);
    const ky = gait.hip[1] - dx*Math.sin(pitch) + dy*Math.cos(pitch);
    assert.ok(kx>720 && kx<880 && ky>440 && ky<550, 'knee left the flank');
    foremost = Math.min(foremost,kx);
    rearmost = Math.max(rearmost,kx);
  }
  assert.ok(rearmost-foremost>70, 'thigh stopped moving across the flank');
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
      }
    }
  }
});
