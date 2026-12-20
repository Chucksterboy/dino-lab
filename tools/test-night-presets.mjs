// Run against a local Vite server. Use a fresh browser profile and intercept
// native commands so this exercises the app without changing a real monitor.
import { chromium, expect } from '@playwright/test';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('preview/night-presets');
await mkdir(root, {recursive:true});
const profile = await mkdtemp(path.join(root,'test-profile-'));
const url = process.env.DINO_LAB_PREVIEW_URL || 'http://127.0.0.1:1420';
const previous = {key:7,adaptiveKey:10,threshold:8,auto:false,gamma:154,brightness:15,contrast:-6,warmth:3};
const errors = [];
let context, page;

async function open(previous) {
  context = await chromium.launchPersistentContext(profile, {
    channel:'msedge',headless:true,viewport:{width:1440,height:960},reducedMotion:'reduce',
  });
  page = context.pages()[0];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(previous=>{
    if (previous) localStorage.setItem('dinolab-night-preset-v1',JSON.stringify(previous));
    globalThis.isTauri=true;
    let status={mode:'off',phase:'off',settings:null,message:null};
    globalThis.calls=[];
    globalThis.__TAURI_EVENT_PLUGIN_INTERNALS__={unregisterListener(){}};
    globalThis.__TAURI_INTERNALS__={
      transformCallback:()=>1,
      metadata:{currentWindow:{label:'main'},currentWebview:{label:'main'}},
      async invoke(cmd,args={}) {
        if(cmd==='secret_preset_status') return {applied:!!globalThis.secret,canRemove:!!globalThis.secret};
        if(cmd==='change_secret_preset') {
          if(globalThis.running) throw 'Please close The Isle before applying or removing Secret Preset.';
          globalThis.secret=args.apply;
          return {applied:args.apply,canRemove:args.apply};
        }
        if(cmd==='night_status') return status;
        if(cmd==='night_preview') return {...args.settings,gamma:181,brightness:24};
        if(cmd==='set_night_mode') {
          globalThis.calls.push(args);
          const {settings,start}=args;
          const requested=start??status.mode;
          const mode=settings?.[requested+'Shortcut']?requested:'off';
          status={mode,settings,phase:mode==='off'?'off':'on',message:null,
            reading:mode==='adaptive'?{scene:12,gamma:209,brightness:26,contrast:10,warmth:7}:null};
          return status;
        }
        if(cmd==='plugin:window|is_minimized') return false;
        if(cmd==='get_close_to_tray'||cmd==='plugin:window|is_visible') return true;
        if(cmd==='plugin:event|listen'||cmd==='plugin:event|unlisten') return 1;
        if(cmd==='check_for_updates') return {status:'current',currentVersion:'0.1.46'};
        throw Error('Unexpected command '+cmd);
      },
    };
  },previous);
  await page.goto(url);
  await button('Night mode').click();
  await expect(button('Apply selected preset')).toBeEnabled();
}
const button=name=>page.getByRole('button',{name,exact:true});
const slider=name=>page.getByRole('slider',{name,exact:true});
const values=()=>page.locator('.night-slider input').evaluateAll(nodes=>nodes.map(input=>input.valueAsNumber));
const commands=()=>page.evaluate(()=>globalThis.calls);
const settings=([gamma,brightness,contrast,warmth])=>({gamma,brightness,contrast,warmth});
async function adjust(numbers) {
  for (const [index,name] of ['Gamma','Brightness','Contrast','Warmth'].entries()) {
    await slider(name).fill(String(numbers[index]));
  }
  expect(await values()).toEqual(numbers);
}
async function select(slot, numbers) {
  await button('Preset '+slot).click();
  await expect(button('Preset '+slot)).toHaveAttribute('aria-pressed','true');
  await expect.poll(values).toEqual(numbers);
}
async function apply(numbers) {
  await button('Apply selected preset').click();
  await expect(button('Stop preset')).toBeEnabled();
  const {start,settings:actual}=(await commands()).at(-1);
  expect(start).toBe('preset');
  expect(actual.preset).toEqual({...previous,...settings(numbers),auto:false});
  expect(actual.presetShortcut).toBe(true);
}
try {
  await open(previous);
  const dialog=page.getByRole('dialog');
  const confirm=name=>dialog.getByRole('button',{name,exact:true}).click();
  await expect(button('Remove')).toBeDisabled();
  await button('Apply').click();
  await expect(dialog).toContainText('Please make sure The Isle is closed before applying.');
  await confirm('Cancel');
  await expect(button('Remove')).toBeDisabled();
  for(const action of ['Apply','Remove']) {
    await page.evaluate(()=>{globalThis.running=true;});
    await button(action).click();
    await confirm(action);
    await expect(page.locator('.secret-preset [role=alert]')).toContainText('close The Isle');
    await page.evaluate(()=>{globalThis.running=false;});
    await button(action).click();
    await page.screenshot({path:path.join(root,'secret-'+action+'.png')});
    await confirm(action);
    await expect(page.locator('.secret-preset [role=status]')).toContainText(action==='Apply'?'read-only':'writable');
    await expect(button(action)).toBeDisabled();
  }
  expect(await commands()).toEqual([]);
  expect(await values()).toEqual([154,15,-6,3]);
  await expect(page.getByLabel('Manual shortcut function key')).toHaveValue('7');
  await expect(page.getByLabel('Adaptive shortcut function key')).toHaveValue('10');
  const saved=[[185,18,5,8],[140,9,-11,-9],[208,28,23,16]];
  for(const [i,values] of saved.entries()) {
    await adjust(values);
    await button((i===0?'Update ':'Save to ')+'Preset '+(i+1)).click();
    await expect(button('Preset '+(i+1))).toHaveAttribute('aria-pressed','true');
    await expect(page.getByText('Preset '+(i+1)+' saved',{exact:true})).toBeVisible();
  }
  for (const [i,row] of saved.entries()) {
    await select(i+1,row);
    saved[i]=row.map(v=>v-1);
    await adjust(saved[i]);
    await button('Update Preset '+(i+1)).click();
  }
  await select(2,saved[1]);
  expect(await commands()).toHaveLength(0);
  // A real process restart clears all JS and native mock state.
  await context.close();
  await open();
  await expect(button('Preset 2')).toHaveAttribute('aria-pressed','true');
  expect(await values()).toEqual(saved[1]);
  expect(await commands()).toHaveLength(0);
  for (const [i,row] of saved.entries()) {
    await select(i+1,row);
    await slider('Brightness').fill('1');
    await apply(row);
    await button('Stop preset').click();
    await expect(button('Apply selected preset')).toBeEnabled();
  }
  await select(2,saved[1]);
  for (const [width,height] of [[1440,960],[1100,760]]) {
    await page.setViewportSize({width,height});
    await page.mouse.move(2,2);
    await page.screenshot({path:path.join(root,'presets-'+width+'.png'),animations:'disabled'});
    const overflow=await page.locator('.night-slot,.night-values,.night-slots,.night-slider').evaluateAll(
      nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className));
    expect(overflow).toEqual([]);
  }
  await page.getByRole('checkbox',{name:'Manual shortcut'}).check();
  await expect.poll(async()=> (await commands()).at(-1).settings?.presetShortcut).toBe(true);
  await select(1,saved[0]);
  await expect.poll(async()=> (await commands()).at(-1)).toMatchObject({
    start:null,settings:{preset:{...settings(saved[0]),auto:false},presetShortcut:true},
  });
  await button('Start adaptive mode').click();
  await expect(button('Stop adaptive mode')).toBeEnabled();
  const before=(await commands()).at(-1);
  expect(before.start).toBe('adaptive');
  await select(3,saved[2]);
  await expect.poll(async()=> (await commands()).at(-1)).toMatchObject({
    start:null,settings:{adaptiveWarmth:before.settings.adaptiveWarmth,adaptiveShortcut:true,preset:{...settings(saved[2]),threshold:8}},
  });
  await expect(page.locator('.night-meter')).toContainText('Gamma 2.09');
  await expect(button('Stop adaptive mode')).toBeVisible();
  await button('Auto').click();
  await expect(slider('Gamma')).toHaveValue('181');
  await button('Update Preset 1').click();
  await apply([181,24,saved[2][2],saved[2][3]]);
  await button('Stop preset').click();
  await expect(button('Apply selected preset')).toBeEnabled();
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('Storage full');};});
  await button('Update Preset 1').click();
  await expect(page.getByRole('alert')).toContainText('temporary');
  expect(errors).toEqual([]);
  console.log('Passed migration, all three saves and updates, selection, restart, Apply, shortcuts, adaptive isolation, calibration and storage failure.');
} finally {
  await context?.close();
  if (path.dirname(profile)===root && path.basename(profile).startsWith('test-profile-')) {
    await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});
  }
}
