/** Bake the same registered scene used on close-up pans before building its lower zoom levels. */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const output = process.argv[2];
if (!output) throw new Error('Supply a staging directory for the detailed overview tiles');
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, strictPort: false } });
await server.listen();
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({ channel: 'msedge' });
try {
  const n = 32;
  const size = 768;
  const folder = path.resolve(output, '5');
  await mkdir(folder, { recursive: true });
  let nextRow = 0, completed = 0;
  async function bakeRows() {
    const page = await browser.newPage();
    await page.goto(origin+'/map/terrain/0/0-0.webp');
    await page.evaluate(async () => {
      const { GatewayRenderer } = await import('/src/lib/gateway-renderer.ts');
      const { MAP_SPAN, MAP_EDGE } = await import('/src/lib/gateway-map.ts');
      let failed = false;
      const painter = new GatewayRenderer(() => {}, () => { failed = true; });
      const canvas = new OffscreenCanvas(1,1);
      window.bakeTile = async ({x,y,n,size}) => {
        const span = MAP_SPAN / n;
        const frame = {width:size,height:size,padding:0,pixelRatio:1,id:0,scale:size/span,
          camera:{x:(x+.5)*span-MAP_EDGE,y:(y+.5)*span-MAP_EDGE,zoom:48}};
        const deadline = performance.now()+60000;
        for (;;) {
          const missing = new Set();
          painter.draw(canvas, frame, missing);
          if (failed || performance.now()>deadline) throw new Error('Incomplete scenery at '+x+','+y+' '+[...missing]);
          if (!missing.size) break;
          await new Promise(resolve=>setTimeout(resolve,30));
        }
        const blob = await canvas.convertToBlob({type:'image/webp',quality:.92});
        const reader = new FileReader();
        return await new Promise((resolve,reject)=>{
          reader.onload=()=>resolve(reader.result.split(',')[1]);
          reader.onerror=()=>reject(reader.error);
          reader.readAsDataURL(blob);
        });
      };
    });
    while (nextRow < n) {
      const y = nextRow++;
      for (let x=0; x<n; x++) {
        const data = await page.evaluate(opts=>window.bakeTile(opts), {x,y,n,size});
        await writeFile(path.join(folder,x+'-'+y+'.webp'),Buffer.from(data,'base64'));
      }
      console.log(++completed+'/'+n+' rows');
    }
    await page.close();
  }
  await Promise.all(Array.from({length:3},bakeRows));
} finally {
  await browser.close();
  await server.close();
}
