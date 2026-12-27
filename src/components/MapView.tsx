import { usePageState } from '../lib/navigation';
import { chord, defaults, keyLabel, shortcutFor, type Keybinds } from '../lib/keybinds';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, Crosshair, Expand, MapPin as PinIcon, Minus, Plus, X } from 'lucide-react';
import {
  fitPoints,
  islandView,
  limitCamera,
  MAP_MAX_ZOOM,
  mapScale,
  parseCoordinates,
  validPin,
} from '../lib/gateway-map';
import type { MapCamera, MapPin, MapPoint, PinSet } from '../lib/gateway-map';
import { GatewayCanvas } from './GatewayCanvas';
import { GatewayLayers, persistLayers, readLayers, ZoneControls } from './GatewayLayers';
import { aiSpawnsFor } from '../lib/gateway-ai';
import { AiSpawnControls, SpawnControls } from './SpawnControls';
import { fitSpawns, spawnsFor } from '../lib/gateway-spawns';
import { loadTrees } from '../lib/gateway-trees';
import { loadGastroliths } from '../lib/gateway-gastroliths';
import './map.css';

const PIN_KEY = 'dinolab-gateway-pins-v1';
const owners = ['you', 'friend'] as const;
type Owner = (typeof owners)[number];
const caption = { you: 'Your location', friend: 'Friend’s location' };
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const coordinateText = (p: MapPin) =>
  'Lat: ' +
  format.format(p.y) +
  '  Long: ' +
  format.format(p.x) +
  (p.altitude === undefined ? '' : '  Alt: ' + format.format(p.altitude));
function loadPins(): PinSet {
  try {
    const saved = JSON.parse(localStorage.getItem(PIN_KEY) ?? 'null');
    return {
      you: validPin(saved?.you) ? saved.you : null,
      friend: validPin(saved?.friend) ? saved.friend : null,
    };
  } catch {
    return { you: null, friend: null };
  }
}

function PinForm({
  owner,
  pin,
  place,
  remove,
  focus,
}: {
  owner: Owner;
  pin: MapPin | null;
  place: (p: MapPin) => void;
  remove: () => void;
  focus: () => void;
}) {
  const [text, setText] = useState(() => (pin ? coordinateText(pin) : ''));
  const [error, setError] = useState('');
  function submit(value: string) {
    try {
      const result = parseCoordinates(value);
      place(result);
      setText(coordinateText(result));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check the coordinates.');
    }
  }
  return (
    <form
      className={'map-pin-form ' + owner}
      onSubmit={(e) => {
        e.preventDefault();
        submit(text);
      }}
    >
      <div className="map-pin-heading">
        <label htmlFor={'map-' + owner}>
          <PinIcon size={15} />
          {caption[owner]}
        </label>
        {pin && (
          <div>
            <button
              type="button"
              title={'Centre on ' + caption[owner].toLowerCase()}
              aria-label={'Centre on ' + caption[owner].toLowerCase()}
              onClick={focus}
            >
              <Crosshair size={15} />
            </button>
            <button
              type="button"
              aria-label={owner === 'you' ? 'Remove your pin' : 'Remove your friend’s pin'}
              title="Remove pin"
              onClick={() => {
                remove();
                setText('');
                setError('');
              }}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
      <div className="map-pin-input">
        <input
          id={'map-' + owner}
          aria-invalid={!!error}
          aria-describedby={error ? 'map-error-' + owner : undefined}
          placeholder="Paste Asset Location"
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text/plain');
            if (!pasted) return;
            e.preventDefault();
            setText(pasted);
            submit(pasted);
          }}
        />
        <button type="submit" title="Place pin" aria-label={owner === 'you' ? 'Place your pin' : 'Place your friend’s pin'}>
          <ArrowDownToLine size={16} />
        </button>
      </div>
      {error && (
        <span className="map-error" id={'map-error-' + owner} role="alert">
          {error}
        </span>
      )}
    </form>
  );
}
function scaleBar(pixelsPerCm: number) {
  const max = 110 / (pixelsPerCm * 100),
    base = 10 ** Math.floor(Math.log10(max));
  const metres = ([5, 2, 1].find((n) => base * n <= max) ?? 1) * base;
  return {
    pixels: metres * 100 * pixelsPerCm,
    text: metres >= 1000 ? metres / 1000 + ' km' : format.format(metres) + ' m',
  };
}

function useMapLayer<T>(enabled: boolean | undefined, load: (signal: AbortSignal) => Promise<T>, retry: number, onError: () => void) {
  const [data, setData] = useState<T>();
  useEffect(() => {
    if (!enabled || data !== undefined) return;
    const controller = new AbortController();
    void load(controller.signal).then(value => {
      if (!controller.signal.aborted) setData(value);
    }).catch(() => {
      if (!controller.signal.aborted) onError();
    });
    return () => controller.abort();
  }, [enabled, data, load, retry, onError]);
  return data;
}

export function MapView({ bindings = defaults }: { bindings?: Keybinds }) {
  const [pins, setPins] = useState<PinSet>(loadPins);
  const [layers, setLayers] = useState(readLayers);
  const [spawnSpecies, setSpawnSpecies] = usePageState('spawnSpecies', '');
  const [ai, setAi] = usePageState('ai', {animal:'all',visible:false});
  const aiAreas = useMemo(()=>aiSpawnsFor(ai.animal),[ai.animal]);
  const spawns = useMemo(()=>spawnsFor(spawnSpecies),[spawnSpecies]);
  useEffect(() => persistLayers(layers), [layers]);
  const [camera, setCamera] = usePageState<MapCamera>('camera', islandView);
  const [size, setSize] = useState({ width: 720, height: 520 });
  const [assetError, setAssetError] = useState(false);
  const [retry, setRetry] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const live = useRef({ camera, size });
  live.current = { camera, size };
  const contacts = useRef(new Map<number, MapPoint>());
  const reportLayerError = useCallback(() => setAssetError(true), []);
  const trees = useMapLayer(layers.sharpening, loadTrees, retry, reportLayerError);
  const gravel = useMapLayer(layers.gastroliths, loadGastroliths, retry, reportLayerError);
  useEffect(() => {
    const host = viewport.current;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width,
        height = entry.contentRect.height;
      if (width < 32 || height < 32) return;
      setSize({ width, height });
      setCamera((c) => limitCamera(c, width, height));
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(PIN_KEY, JSON.stringify(pins));
    } catch {
      /* Pins remain available for the session. */
    }
  }, [pins]);
  const zoomAt = useCallback((factor: number, anchor?: MapPoint, move?: MapPoint) => {
    const { width, height } = live.current.size;
    setCamera((c) => {
      const next = limitCamera({ ...c, zoom: c.zoom * factor }, width, height);
      const px = (anchor?.x ?? width / 2) - width / 2,
        py = (anchor?.y ?? height / 2) - height / 2;
      const was = mapScale(width, height, c.zoom),
        now = mapScale(width, height, next.zoom);
      return limitCamera(
        {
          zoom: next.zoom,
          x: c.x + px / was - (px + (move?.x ?? 0)) / now,
          y: c.y + py / was - (py + (move?.y ?? 0)) / now,
        },
        width,
        height,
      );
    });
  }, []);
  useEffect(() => {
    const host = viewport.current;
    if (!host) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = host.getBoundingClientRect();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1);
      zoomAt(Math.exp(-Math.max(-480, Math.min(480, delta)) * 0.0025), {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };
    host.addEventListener('wheel', wheel, { passive: false });
    return () => host.removeEventListener('wheel', wheel);
  }, [zoomAt]);
  const fit = (ps: PinSet) =>
    setCamera(
      fitPoints(
        Object.values(ps).filter((p): p is MapPin => !!p),
        size.width,
        size.height,
      ),
    );
  const place = (owner: Owner, p: MapPin) => {
    const updated = { ...pins, [owner]: p };
    setPins(updated);
    fit(updated);
  };
  const scale = mapScale(size.width, size.height, camera.zoom),
    bar = scaleBar(scale);
  const ds =
    pins.you && pins.friend ? Math.hypot(pins.you.x - pins.friend.x, pins.you.y - pins.friend.y) / 100 : null;
  return (
    <section className="map-page">
      <header className="map-title">
        <h1>Gateway map</h1>
        <p>Paste your in-game <strong>Asset Location</strong> below to place a pin.</p>
      </header>
      <div className="map-frame">
        <div
          className="map-viewport"
          ref={viewport}
          tabIndex={0}
          role="region"
          aria-label={`Gateway map. Pan with ${[bindings.panLeft, bindings.panRight, bindings.panUp, bindings.panDown].map(keyLabel).join(', ')}. Zoom with ${keyLabel(bindings.zoomIn)} and ${keyLabel(bindings.zoomOut)}. Reset with ${keyLabel(bindings.resetMap)}.`}
          onDoubleClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            zoomAt(2, { x: e.clientX - box.left, y: e.clientY - box.top });
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            contacts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerUp={(e) => contacts.current.delete(e.pointerId)}
          onPointerCancel={(e) => contacts.current.delete(e.pointerId)}
          onLostPointerCapture={(e) => contacts.current.delete(e.pointerId)}
          onPointerMove={(e) => {
            const tracked = contacts.current,
              previous = tracked.get(e.pointerId);
            if (!previous) return;
            const next = { x: e.clientX, y: e.clientY };
            const other = tracked.size > 1 ? [...tracked.entries()].find(([id]) => id !== e.pointerId)?.[1] : undefined;
            tracked.set(e.pointerId, next);
            if (other) {
              const before = Math.hypot(previous.x - other.x, previous.y - other.y),
                after = Math.hypot(next.x - other.x, next.y - other.y);
              if (before > 3 && after > 3) {
                const box = e.currentTarget.getBoundingClientRect();
                zoomAt(
                  after / before,
                  { x: (previous.x + other.x) / 2 - box.left, y: (previous.y + other.y) / 2 - box.top },
                  { x: (next.x - previous.x) / 2, y: (next.y - previous.y) / 2 },
                );
              }
            } else zoomAt(1, undefined, { x: next.x - previous.x, y: next.y - previous.y });
          }}
          onKeyDown={(e) => {
            const action = shortcutFor(bindings, 'Map', chord(e.nativeEvent));
            if (!action) return;
            const delta: Record<string, MapPoint> = {
              panLeft: { x: 90, y: 0 },
              panRight: { x: -90, y: 0 },
              panUp: { x: 0, y: 90 },
              panDown: { x: 0, y: -90 },
            };
            e.preventDefault();
            if (delta[action]) zoomAt(1, undefined, delta[action]);
            else if (action === 'resetMap') setCamera(islandView);
            else zoomAt(action === 'zoomOut' ? 0.5 : 2);
          }}
        >
          <GatewayCanvas
            key={retry}
            view={{ camera, ...size, spawnSpecies, pixelRatio: Math.min(window.devicePixelRatio || 1, 3) }}
            onError={reportLayerError}
          />
          <GatewayLayers camera={camera} scale={scale} {...size} layers={layers} pins={pins} spawns={spawns} trees={trees} gravel={gravel}
            aiAreas={ai.visible ? aiAreas : undefined} numberAi={ai.animal !== 'all'} />
          {owners.map((owner) => {
            const p = pins[owner];
            if (!p) return null;
            return (
              <span
                key={owner}
                className={'map-marker ' + owner}
                role="img"
                aria-label={caption[owner] + ' at ' + coordinateText(p)}
                style={{
                  left: size.width / 2 + (p.x - camera.x) * scale,
                  top: size.height / 2 + (p.y - camera.y) * scale,
                }}
              >
                <i />
                <b>{owner === 'you' ? 'You' : 'Friend'}</b>
              </span>
            );
          })}
        </div>
        <span className="atlas-compass" aria-label="North">
          <b>N</b>
          <i />
        </span>
        <div className="gateway-map-options">
          <ZoneControls layers={layers} toggle={(kind) => setLayers((current) => ({...current, [kind]: !current[kind]}))} />
          <SpawnControls selected={spawnSpecies} areas={spawns}
            choose={id=>{
              setSpawnSpecies(id);
              if(id) setCamera(fitSpawns(spawnsFor(id),size.width,size.height));
            }}
            focus={areas=>setCamera(fitSpawns(areas,size.width,size.height))} />
          <AiSpawnControls animal={ai.animal} visible={ai.visible} areas={aiAreas}
            choose={(animal,visible)=>{
              setAi({animal,visible});
              if(visible) setCamera(fitSpawns(aiSpawnsFor(animal),size.width,size.height));
            }}
            focus={areas=>setCamera(fitSpawns(areas,size.width,size.height))} />
        </div>
        <div className="map-tools">
          <button
            aria-label="Zoom in"
            title={'Zoom in · '+keyLabel(bindings.zoomIn)}
            disabled={camera.zoom >= MAP_MAX_ZOOM}
            onClick={() => zoomAt(2)}
          >
            <Plus size={18} />
          </button>
          <button
            aria-label="Zoom out"
            title={'Zoom out · '+keyLabel(bindings.zoomOut)}
            disabled={camera.zoom <= 1}
            onClick={() => zoomAt(0.5)}
          >
            <Minus size={18} />
          </button>
          <button
            aria-label="Show whole island"
            title={'Show whole island · '+keyLabel(bindings.resetMap)}
            onClick={() => setCamera(islandView)}
          >
            <Expand size={17} />
          </button>
          <button
            aria-label="Show all pins"
            title="Show all pins"
            disabled={!pins.you && !pins.friend}
            onClick={() => fit(pins)}
          >
            <Crosshair size={17} />
          </button>
        </div>
        {assetError && (
          <button
            className="map-retry"
            onClick={() => {
              setAssetError(false);
              setRetry((n) => n + 1);
            }}
          >
            Retry loading map
          </button>
        )}
        <div className="map-scale">
          <span style={{ width: bar.pixels }} />
          {bar.text}
        </div>
        {ds !== null && (
          <span className="map-distance" title="Straight-line distance on the map" aria-live="polite">
            Distance{' '}
            <strong>
              {ds >= 1000
                ? format.format(Math.round(ds / 10) / 100) + ' km'
                : format.format(Math.round(ds)) + ' m'}
            </strong>
          </span>
        )}
      </div>
      <div className="map-pin-dock">
        {owners.map((owner) => (
          <PinForm
            key={owner}
            owner={owner}
            pin={pins[owner]}
            place={(p) => place(owner, p)}
            remove={() => setPins((prev) => ({ ...prev, [owner]: null }))}
            focus={() => {
              if (pins[owner]) setCamera(fitPoints([pins[owner]!], size.width, size.height));
            }}
          />
        ))}
      </div>
    </section>
  );
}
