import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configure, defaults, levels, previewTable, readPreferences, savedPreset, saveSlot, selectedPreset, shades, slots, standardPreview } from '../src/lib/night-mode.ts';

test('The previous manual setup becomes Preset 1 and keeps both shortcut keys and shadow calibration',()=>{
  const old={...defaults,key:6,adaptiveKey:7,auto:false,threshold:12,gamma:188,brightness:23,contrast:-15,warmth:11};
  const prefs=readPreferences(null,JSON.stringify({...old,armed:true,presetShortcut:true}));
  assert.equal(prefs.selected,0);
  assert.deepEqual(prefs.presets,[levels(old),null,null]);
  assert.deepEqual(selectedPreset(prefs),old);
  assert.equal(prefs.adaptiveWarmth,11);
  assert.deepEqual(readPreferences('{',JSON.stringify(old)),prefs);
  assert.deepEqual(selectedPreset(readPreferences(null,null)),{...defaults,auto:false});
});

test('All three slots save, update and restore exact manual levels without persisting activation',()=>{
  let prefs=readPreferences(null,null);
  for (const slot of slots) {
    prefs=saveSlot(prefs,slot,{gamma:100+slot*60,brightness:slot*15,contrast:-20+25*slot,warmth:slot*20-20});
    assert.equal(prefs.selected,slot);
  }
  const original=prefs;
  for (const slot of slots) {
    const updated={...defaults,auto:true,gamma:175+slot,brightness:11+slot,contrast:-7,warmth:12,key:10,adaptiveKey:11,threshold:32};
    const saved=saveSlot(original,slot,updated);
    const restored=readPreferences(JSON.stringify({...saved,presetShortcut:true,adaptiveShortcut:true,mode:'adaptive'}),null);
    assert.deepEqual(restored,saved);
    const applied=configure(selectedPreset(restored),null,'preset',true)!;
    assert.deepEqual(applied.preset,{...defaults,auto:false,...levels(updated)});
    assert.equal(applied.adaptiveShortcut,false);
    for (const other of slots) if(other!==slot) assert.deepEqual(restored.presets[other],original.presets[other]);
    assert.notDeepEqual(original.presets[slot],restored.presets[slot]);
  }
});

test('Corrupt or empty selections fall back without losing the other saved presets',()=>{
  const valid={gamma:176,brightness:19,contrast:-12,warmth:15};
  for(const bad of [{gamma:221},{brightness:-1},{contrast:31},{warmth:21},{contrast:undefined},{gamma:'100'},{warmth:.5}]) {
    const invalid={...valid,...bad};
    const prefs=readPreferences(JSON.stringify({selected:1,presets:[null,invalid,{...valid,armed:true}],adaptiveWarmth:222}),null);
    assert.deepEqual(prefs.presets,[levels(defaults),null,valid]);
    assert.equal(prefs.selected,0);
    assert.equal(prefs.adaptiveWarmth,0);
  }
  for(const selected of [-1,3,1.2,'1',null,1]) {
    assert.equal(readPreferences(JSON.stringify({selected,presets:[valid,null,null]}),null).selected,0);
  }
});

test('Night mode never restores activation from disk and rejects bad settings',()=>{
  const custom={...defaults,auto:false,warmth:8,brightness:23,gamma:212,key:9,adaptiveKey:7};
  assert.deepEqual(savedPreset(JSON.stringify({...custom,armed:true,on:true,adaptive:true,presetShortcut:true,adaptiveShortcut:true})),custom);
  assert.deepEqual(savedPreset(JSON.stringify({...custom,contrast:undefined})),custom);
  assert.deepEqual(savedPreset(JSON.stringify({...custom,contrast:31})),defaults);
  for(const bad of ['null','{',...[{key:12},{key:5},{gamma:101.5},{threshold:0},{brightness:-3},{auto:1},{warmth:21}].map(d=>JSON.stringify({...custom,...d}))]) {
    assert.deepEqual(savedPreset(bad),defaults);
  }
});

test('Older shortcut preferences keep their key and get a distinct adaptive key',()=>{
  for(const key of [6,7,8,9,10,11]) {
    for(const adaptiveKey of [undefined, key, 12]) {
      const saved=savedPreset(JSON.stringify({...defaults,key,adaptiveKey,gamma:151}));
      assert.equal(saved.key,key);
      assert.equal(saved.adaptiveKey,key===9?8:9);
      assert.equal(saved.gamma,151);
    }
  }
});

test('Manual and adaptive shortcuts arm separately and preserve exact manual levels',()=>{
  const preset={...defaults,auto:false,gamma:194,brightness:27,contrast:-6,warmth:-12};
  const manual=configure(preset,null,'preset',true);
  assert.deepEqual(manual,{preset,presetShortcut:true,adaptiveShortcut:false});
  const adaptive=configure(preset,null,'adaptive',true);
  assert.deepEqual(adaptive,{preset,presetShortcut:false,adaptiveShortcut:true});
  const both=configure(preset,manual,'adaptive',true);
  assert.deepEqual(both,configure(preset,adaptive,'preset',true));
  assert.deepEqual(configure(preset,both,'preset',false),adaptive);
  assert.deepEqual(configure(preset,both,'adaptive',false),manual);
  assert.equal(configure(preset,manual,'preset',false),null);
});

test('Contrast expands midtones without clipping the endpoints or inverting shadows',()=>{
  const values=(contrast:number)=>previewTable({...defaults,gamma:100,brightness:0,contrast},0).split(' ').map(Number);
  const soft=values(-20), hard=values(30);
  assert.ok(hard[64]<soft[64] && hard[192]>soft[192]);
  for (const row of [soft,hard]) {
    assert.equal(row[0],0);
    assert.equal(row[255],1);
    assert.ok(row.every((n,i)=>!i||n>row[i-1]));
  }
});

test('Fallback agrees with the Windows preset at the calibrated reference tones',()=>{
  const tuned=standardPreview(defaults);
  assert.deepEqual(tuned,defaults);
  const values=previewTable(tuned,0).split(' ').map(x=>Math.round(Number(x)*255));
  assert.deepEqual([0,8,16,32,64,128,192,255].map(i=>values[i]),[0,34,52,79,118,175,219,255]);
  const manual={...defaults,auto:false,gamma:139,brightness:10};
  assert.deepEqual(standardPreview(manual),manual);
});

test('Darker displays receive more lift without crushing whites or reversing tones',()=>{
  let last=0;
  for(const threshold of shades) {
    const tuned=standardPreview({...defaults,threshold});
    const x=Number(previewTable(tuned,0).split(' ')[16]);
    assert.ok(x>last);
    last=x;
    for(const tint of [-1,0,1]) {
      const lut=previewTable({...tuned,warmth:20},tint).split(' ').map(Number);
      assert.equal(lut[0],0);
      assert.equal(lut[255],1);
      assert.ok(lut.every((n,i)=>i===0||n>lut[i-1]));
    }
  }
});
