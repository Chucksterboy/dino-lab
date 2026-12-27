import { memo } from 'react';
import landmarks from '../data/gateway-landmarks.json';
import zones from '../data/gateway-zones.json';
import { MAP_EDGE, type MapCamera, type PinSet } from '../lib/gateway-map';
import { GRAVEL_CELL_CM, gravelPath, type GravelSurvey } from '../lib/gateway-gastroliths';
import type { AiZone } from '../lib/gateway-ai';
import type { SpawnArea } from '../lib/gateway-spawns';
import { treeNames, treePaths } from '../lib/gateway-trees';

const titles = { migration: 'Migration zones', patrol: 'Patrol zones', sanctuary: 'Sanctuaries' };
type Layer = keyof typeof titles;
export type MapLayers = Record<Layer, boolean> & { sharpening?: boolean; gastroliths?: boolean };
const kinds = Object.keys(titles) as Layer[];
const key = 'dinolab-gateway-zones-v1';

export function readLayers(): MapLayers {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? '{}');
  } catch { /* Use the initial map when storage is unavailable. */ }
  return {
    migration: saved?.migration === true,
    patrol: saved?.patrol === true,
    sanctuary: saved?.sanctuary === true,
    sharpening: saved?.sharpening === true,
    gastroliths: saved?.gastroliths === true,
  };
}

export function persistLayers(layers: MapLayers) {
  try { localStorage.setItem(key, JSON.stringify(layers)); } catch { /* Session state still works. */ }
}

export function ZoneControls({ layers, toggle }: { layers: MapLayers; toggle: (kind: keyof MapLayers) => void }) {
  return (
    <fieldset className="gateway-layer-controls" aria-label="Map layers" title="Mapped areas. Active zones depend on the server.">
      {kinds.map((kind) => (
        <label key={kind} className={'gateway-layer-switch ' + kind}>
          <input type="checkbox" checked={layers[kind]} onChange={() => toggle(kind)} />
          <span className="gateway-switch-track" aria-hidden="true" />
          {titles[kind]}
        </label>
      ))}
      <label className="gateway-layer-switch gastroliths" title="Exposed gravel where you can forage for gastroliths">
        <input type="checkbox" checked={!!layers.gastroliths} onChange={() => toggle('gastroliths')} />
        <span className="gateway-switch-track" aria-hidden="true" />
        Gastroliths
      </label>
      {layers.gastroliths && <small className="gateway-gravel-tip">
        Forage on the highlighted gravel. Move at least 10 m between bites.
      </small>}
      <label className="gateway-layer-switch sharpening" title="Possible trees for Baryonyx to sharpen its claws">
        <input type="checkbox" checked={!!layers.sharpening} onChange={() => toggle('sharpening')} />
        <span className="gateway-switch-track" aria-hidden="true" />
        Baryonyx trees
      </label>
      {layers.sharpening && <div className="gateway-tree-key">
        {treeNames.map((name, i) => <span key={name} className={'tree-' + i}>{name}</span>)}
        <small>Possible sharpening spots. Try E by a trunk.</small>
      </div>}
    </fieldset>
  );
}

const zoneExtents = new Map(zones.map((z) => {
  if (z.circle) {
    const [x, y, r] = z.circle;
    return [z.id, [x-r, y-r, x+r, y+r]] as const;
  }
  const xs = z.polygon!.map(([x]) => x);
  const ys = z.polygon!.map(([, y]) => y);
  return [z.id, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]] as const;
}));

const ZoneShapes = memo(function ZoneShapes({ layers, x, y, halfWidth, halfHeight }: {
  layers: MapLayers; x: number; y: number; halfWidth: number; halfHeight: number;
}) {
  const nearby = zones.filter((z) => {
    const [left, top, right, bottom] = zoneExtents.get(z.id)!;
    return right >= x-halfWidth && left <= x+halfWidth && bottom >= y-halfHeight && top <= y+halfHeight;
  });
  return kinds.map((kind) => layers[kind] && (
    <g key={kind} className={'gateway-zone ' + kind} data-zone-layer={kind}>
      {nearby.filter((z) => z.kind === kind).map((z) => z.circle
        ? <circle key={z.id} cx={z.circle[0]} cy={z.circle[1]} r={z.circle[2]} vectorEffect="non-scaling-stroke" />
        : <polygon key={z.id} points={z.polygon!.map((p) => p.join(',')).join(' ')} vectorEffect="non-scaling-stroke" />)}
    </g>
  ));
});

const GravelAreas = memo(function GravelAreas({ survey, x, y, halfWidth, halfHeight, scale }: {
  survey: GravelSurvey; x: number; y: number; halfWidth: number; halfHeight: number; scale: number;
}) {
  const d = gravelPath(survey, x, y, halfWidth, halfHeight, scale);
  if (!d) return null;
  const overview = scale * GRAVEL_CELL_CM < .65;
  return <g data-zone-layer="gastroliths" className="gateway-gravel"
    transform={`translate(${-MAP_EDGE} ${-MAP_EDGE}) scale(${GRAVEL_CELL_CM})`} strokeLinejoin="round">
    <path d={d} fill="none" stroke="#351920" strokeOpacity=".85" strokeWidth={overview ? 3.5 : 2.8}
      vectorEffect="non-scaling-stroke" />
    <path d={d} fillRule="evenodd" fill="currentColor" fillOpacity={overview ? .9 : .38}
      stroke="currentColor" strokeWidth={overview ? 2 : 1.5} vectorEffect="non-scaling-stroke" />
  </g>;
});

const TreeMarkers = memo(function TreeMarkers({ trees, x, y, halfWidth, halfHeight, scale }: {
  trees: DataView; x: number; y: number; halfWidth: number; halfHeight: number; scale: number;
}) {
  const size = scale < .03 ? 4 : 7;
  return <g fill="none" opacity={size===4 ? .87 : 1} strokeLinecap="round" data-tree-layer="sharpening">
    {treePaths(trees,x,y,halfWidth,halfHeight,scale).map((d,i) => d && (
      <g key={i} className={'tree-' + i}>
        <path d={d} stroke="#0a211e" strokeWidth={size+2.5} vectorEffect="non-scaling-stroke" />
        <path d={d} stroke="currentColor" strokeWidth={size} vectorEffect="non-scaling-stroke" />
      </g>
    ))}
  </g>;
});

const AiShapes = memo(function AiShapes({areas}: {areas:AiZone[]}) {
  return <g className="gateway-zone ai" data-zone-layer="ai">
    {areas.map(area=>area.path && <path key={area.id} data-ai-area={area.id} d={area.path} vectorEffect="non-scaling-stroke"/>)}
  </g>;
});

export function GatewayLayers({ camera, scale, width, height, layers, pins, spawns=[], trees, gravel, aiAreas=[], numberAi=false }: {
  aiAreas?: AiZone[]; numberAi?: boolean;
  camera: MapCamera; scale: number; width: number; height: number; layers: MapLayers; pins: PinSet;
  spawns?: SpawnArea[];
  trees?: DataView;
  gravel?: GravelSurvey;
}) {
  const markers = spawns.map((area,index)=>{
    const x=width/2+(area.x-camera.x)*scale, y=height/2+(area.y-camera.y)*scale;
    const pinned=Object.values(pins).some(pin=>pin && Math.hypot(area.x-pin.x,area.y-pin.y)*scale<32);
    return {area,index,x,y:y+(pinned?26:0)};
  });
  const aiMarkers: {area:AiZone; index:number; x:number; y:number; dx:number; dy:number}[] = [];
  aiAreas.forEach((area,index)=>{
    if (!numberAi && area.path) return;
    const x=width/2+(area.x-camera.x)*scale, y=height/2+(area.y-camera.y)*scale;
    // Keep close neighbours legible in the coastal clusters. A leader connects
    // each displaced number to its original position.
    const occupied = [...markers,...aiMarkers];
    const [dx,dy]=[[0,0],[0,24],[24,0],[-24,0],[0,-24],[17,17],[-17,17],[17,-17],[-17,-17]].find(([u,v])=>
      !occupied.some(m=>Math.hypot(x+u-m.x,y+v-m.y)<22) &&
      !Object.values(pins).some(pin=>pin && Math.hypot((area.x-pin.x)*scale+u,(area.y-pin.y)*scale+v)<23)
    ) ?? [0,0];
    aiMarkers.push({area,index,x:x+dx,y:y+dy,dx,dy});
  });
  const occupied = [...markers,...aiMarkers];
  const visible: { name: string; kind: string; x: number; y: number; width: number; top: number }[] = [];
  for (const p of landmarks) {
    if (camera.zoom < p.minZoom) continue;
    const x = width / 2 + (p.x - camera.x) * scale;
    const y = height / 2 + (p.y - camera.y) * scale;
    const labelWidth = p.name.length * (p.kind === 'region' ? 8.2 : 7.1) + 15;
    if (x < labelWidth / 2 || x > width - labelWidth / 2 || y < 23 || y > height - 4) continue;
    const sharesPin = Object.values(pins).some((pin) => pin &&
      Math.abs(p.x-pin.x)*scale < labelWidth/2+45 && Math.abs(p.y-pin.y)*scale < 22);
    const top = sharesPin ? 7 : -22;
    if (y+top+18>height || occupied.some(m=>Math.abs(x-m.x)<labelWidth/2+15 && Math.abs(y+top+9-m.y)<24) || visible.some((q) =>
      Math.abs(x-q.x) < (labelWidth+q.width)/2+4 && Math.abs(y+top-q.y-q.top) < 21)) continue;
    visible.push({ name: p.name, kind: p.kind, x, y, width: labelWidth, top });
  }
  const pad = 160;
  const cx = Math.round(camera.x * scale / pad) * pad / scale;
  const cy = Math.round(camera.y * scale / pad) * pad / scale;
  return (<>
    {(spawns.length>0 || aiAreas.length>0 || layers.sharpening || layers.gastroliths || kinds.some((kind) => layers[kind])) && (
      <svg className="gateway-zone-plane" width={width+2*pad} height={height+2*pad} aria-hidden="true"
        style={{transform: `translate3d(${(cx-camera.x)*scale-pad}px,${(cy-camera.y)*scale-pad}px,0)`}}>
        <g transform={`translate(${width/2+pad} ${height/2+pad}) scale(${scale}) translate(${-cx} ${-cy})`}>
          <ZoneShapes layers={layers} x={cx} y={cy} halfWidth={(width/2+pad)/scale} halfHeight={(height/2+pad)/scale} />
          {aiAreas.length>0 && <AiShapes areas={aiAreas}/>}
          {spawns.length>0 && <g className="gateway-zone spawn" data-zone-layer="spawn">
            {spawns.map(area=><polygon key={area.name} data-spawn={area.name}
              points={area.corners.map(p=>p.x+','+p.y).join(' ')} vectorEffect="non-scaling-stroke"/>)}
          </g>}
          {layers.gastroliths && gravel && <GravelAreas survey={gravel} scale={scale} x={cx} y={cy}
            halfWidth={(width/2+pad)/scale} halfHeight={(height/2+pad)/scale} />}
          {layers.sharpening && trees && <TreeMarkers trees={trees} scale={scale} x={cx} y={cy}
            halfWidth={(width/2+pad)/scale} halfHeight={(height/2+pad)/scale} />}
        </g>
      </svg>
    )}
    <svg className="gateway-overlays" width={width} height={height} aria-hidden="true">
      {aiMarkers.map(({area,index,x,y,dx,dy})=>(
        <g key={area.id} className="ai-spawn-marker" data-approximate={!area.path}
          transform={`translate(${x} ${y})`}>
          {(dx!==0 || dy!==0) && <line x2={-dx} y2={-dy} stroke={area.path?'#d7b2ff':'#ffb24c'} strokeWidth="1.5"/>}
          <circle r={numberAi ? 10 : 7}/>
          {numberAi && <text y="4" textAnchor="middle">{index+1}</text>}
        </g>
      ))}
      {markers.map(({area,index,x,y})=>(
        <g key={area.name} className="gateway-spawn-marker" transform={`translate(${x} ${y})`}>
          <circle r="11" />
          <text y="4" textAnchor="middle">{index+1}</text>
        </g>
      ))}
      {visible.map((p) => (
        <g key={p.name} className={'gateway-place '+p.kind} transform={`translate(${p.x} ${p.y})`}>
          <rect x={-p.width/2} y={p.top} width={p.width} height={18} rx={4} />
          <text y={p.top+13} textAnchor="middle">{p.name}</text>
          <circle r={2} />
        </g>
      ))}
    </svg>
  </>);
}
