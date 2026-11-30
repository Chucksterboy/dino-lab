"""Render an original shaded atlas from extracted Gateway landscape and placement records.
Usage: python tools/map/render-gateway.py <capture directory> <public/map>
Requires numpy and Pillow. Landscape positions and elevations are in Unreal centimetres.
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 8192
STEP = 150
EDGE = N * STEP / 2
OCEAN = 20210
TILE = 512


def load_fields(source):
    heights = np.full((N, N), 5500, np.uint16)
    for record in (source / 'sections.tsv').read_text().splitlines():
        entry, x, y, *_ = record.split('\t')
        x, y = int(x) + 32, int(y) + 32
        heights[y:y+255, x:x+255] = np.fromfile(source / 'height' / (entry+'.dat'), '<u2').reshape(255, 255)
    return heights


def world_to_grid(value):
    return (value + EDGE) / STEP


def water_surface(source, height):
    names = (source / 'main-names.txt').read_text(encoding='utf-8-sig').splitlines()
    data = [json.loads(line) for line in (source / 'water.ndjson').read_text(encoding='utf-8-sig').splitlines()]
    surface = np.full((N, N), OCEAN, np.float32)
    mud = Image.new('L', (N, N))
    river = Image.new('F', (N, N), OCEAN)
    river_quads = []
    places = {}
    for record in data:
        owner = names[record['outer']]
        props = record['props']
        pos = props.get('RelativeLocation', {})
        if record['name'] == 'SpawnZone' and pos:
            name = owner.split('_UAID')[0].removeprefix('SpawnBounds_').replace('_', ' ')
            places.setdefault(name, []).append([pos['X'], pos['Y']])
        if record['name'] == 'Root' and 'AquaticSurface' in owner and 'Ocean' not in owner and pos:
            s = props.get('RelativeScale3D', {})
            # The water plane is one metre across before the actor transform.
            a, b = abs(s.get('X', 1))*50/STEP, abs(s.get('Y', 1))*50/STEP
            x, y = world_to_grid(pos['X']), world_to_grid(pos['Y'])
            angle = math.radians(props.get('RelativeRotation', {}).get('Yaw', 0))
            radius = math.ceil(math.hypot(a, b)) + 2
            x0, x1 = max(0, int(x)-radius), min(N, int(x)+radius+1)
            y0, y1 = max(0, int(y)-radius), min(N, int(y)+radius+1)
            if x0 >= x1 or y0 >= y1:
                continue
            yy, xx = np.ogrid[y0:y1, x0:x1]
            dx, dy = xx-x, yy-y
            inside = (abs(dx*math.cos(angle)+dy*math.sin(angle)) <= a) & (abs(-dx*math.sin(angle)+dy*math.cos(angle)) <= b)
            if 'Mud' in owner:
                ground = (height[y0:y1,x0:x1].astype('f')-32768)*500/128+98511
                mask = inside & (ground <= pos['Z']+25)
                mud.paste(255, (x0,y0,x1,y1), Image.fromarray(mask.astype('uint8')*255))
            else:
                piece = surface[y0:y1,x0:x1]
                np.maximum(piece, pos['Z'], out=piece, where=inside)
        if record['type'] == 'SplineMeshComponent' and 'RiverSystem' in owner:
            sp = props.get('SplineParams', {})
            if not sp.get('StartPos') or not sp.get('EndPos'):
                continue
            vec = lambda name: np.array([sp.get(name, {}).get(k, 0) for k in ('X', 'Y', 'Z')], dtype=float)
            a, b = vec('StartPos'), vec('EndPos')
            if np.linalg.norm(a-b) < 10:
                continue
            ta, tb = vec('StartTangent'), vec('EndTangent')
            steps = max(4, math.ceil(np.linalg.norm(b-a)/180))
            previous = None
            for t in np.linspace(0, 1, steps+1):
                u = 1-t
                xyz = (1+2*t)*u*u*a + t*u*u*ta + t*t*(3-2*t)*b - t*t*u*tb
                width = abs(sp.get('StartScale', {}).get('X', 1)*u+sp.get('EndScale', {}).get('X', 1)*t)
                tangent = 6*t*u*(b-a)+(3*t*t-4*t+1)*ta+(3*t*t-2*t)*tb
                norm = np.hypot(*tangent[:2])
                if norm < .001: continue
                # Native SM_River_PlaneOver spans 1,250 cm across its spline.
                normal = np.array([-tangent[1],tangent[0]])/norm*625.0002*width/STEP
                center = world_to_grid(xyz[:2])
                edges = [tuple(center+normal),tuple(center-normal)]
                if previous:
                    river_quads.append((float(xyz[2]), [previous[0],edges[0],edges[1],previous[1]]))
                previous = edges
    # Sections overlap at drops. A top-down view sees the highest water first.
    brush = ImageDraw.Draw(river)
    for elevation, quad in sorted(river_quads, key=lambda item: item[0]):
        brush.polygon(quad, fill=elevation)
    np.maximum(surface, np.asarray(river), out=surface)
    with np.load(source/'surface'/'waterfalls'/'surface.npz') as cascades:
        samples, water, falls = cascades['samples'], cascades['water'], cascades['falls']
    top = np.maximum(surface.flat[samples], water)
    surface.flat[samples] = top
    visible_falls = samples[falls >= top-1]
    # East Plains has several spawn volumes. Other repeated names can be distant access points.
    labels = [{'name':k, 'x':round(v[0][0]), 'y':round(v[0][1])} for k,v in places.items()]
    return surface, np.asarray(mud), labels, visible_falls


def lut(values, stops):
    return np.stack([np.interp(values, [s[0] for s in stops], [s[1][i] for s in stops]) for i in range(3)], axis=-1).astype('f')


def render(source, dest):
    dest.mkdir(parents=True,exist_ok=True)
    height = load_fields(source)
    surface, mud, labels, visible_falls = water_surface(source, height)
    cover = np.asarray(Image.open(source/'forest-density.png').resize((N, N), Image.Resampling.BILINEAR))
    relief = Image.new('RGB', (N, N))
    materials = [Image.new('L', (1024, 1024)) for _ in range(4)]
    # Terrain and bathymetry share the same sun, coastline and height datum at every tile edge.
    for y0 in range(0, N, 128):
        y1 = min(N, y0+128)
        lo, hi = max(0,y0-1), min(N,y1+1)
        alt = (height[lo:hi].astype('f')-32768)*500/128+98511
        gy,gx = np.gradient(alt, STEP)
        seg = slice(y0-lo,y1-lo)
        gy,gx,alt=gy[seg],gx[seg],alt[seg]
        ground=(alt-OCEAN)/100
        canopy=cover[y0:y1].astype('f')/255
        land=lut(ground,[(-20,(111,146,94)),(0,(218,205,140)),(3,(194,181,109)),(11,(146,172,92)),(28,(116,161,89)),(80,(114,160,95)),(145,(147,169,108)),(220,(171,173,127)),(310,(174,167,133)),(410,(194,185,157)),(500,(223,215,187))])
        wood=lut(ground,[(0,(53,112,83)),(75,(46,111,79)),(180,(71,125,83)),(310,(102,144,99)),(475,(128,149,111))])
        forest=np.minimum(.95,canopy*.98)[...,None]
        color=land*(1-forest)+wood*forest
        slope=np.hypot(gx,gy)
        rock=np.clip((slope-.5)*.83,0,.82)[...,None]
        color=color*(1-rock)+np.array([157,149,123])*rock
        illumination=np.clip((-.52*gx-.64*gy+.92)/np.sqrt(1+gx*gx+gy*gy),-.27,1.39)
        color*= (.62+.42*illumination)[...,None]
        depth=(surface[y0:y1]-alt)/100
        is_wet=depth>0
        forest_floor = np.maximum(canopy, mud[y0:y1] / 255)
        sand = np.clip((6-ground)/5, 0, 1) * (1-forest_floor)
        stone = np.clip((slope-.36)*1.3 + (ground-300)/230, 0, 1)
        stone = np.maximum(stone, np.clip((slope-.45)*1.5, 0, 1))
        for material, weight in zip(materials, [(1-stone)*(1-sand)*(1-forest_floor),
                (1-stone)*(1-sand)*forest_floor, (1-stone)*sand, stone]):
            mask = Image.fromarray(np.rint(weight*(~is_wet)*255).astype('uint8'))
            material.paste(mask.resize((1024,(y1-y0)//8),Image.Resampling.BOX),(0,y0//8))
        ocean=lut(depth,[(0,(134,227,194)),(2,(75,198,179)),(8,(42,169,161)),(23,(24,131,144)),(58,(20,102,127)),(115,(21,78,104)),(195,(23,59,81)),(310,(20,48,68))])
        ocean*=np.clip(.94-.09*gx-.08*gy,.78,1.12)[...,None]
        # Use a lighter water colour on the visible faces of the falling sheets.
        falling = visible_falls[(visible_falls >= y0*N) & (visible_falls < y1*N)] - y0*N
        cascade_y, cascade_x = np.divmod(falling, N)
        foam = (.26+.22*np.minimum(1,slope[cascade_y,cascade_x]))[:,None]
        ocean[cascade_y,cascade_x] = ocean[cascade_y,cascade_x]*(1-foam) + np.array([177,231,219])*foam
        cont=np.maximum(0,1-abs((ground+10)%20-10)/np.clip(slope*.85,.12,2))
        color*= (1-.12*cont)[...,None]
        ocean*= (1-.055*np.maximum(0,1-np.abs((depth+10)%20-10)/.65))[...,None]
        ink=np.where(is_wet[...,None],ocean,color)
        ink=np.where((mud[y0:y1]>0)[...,None],ink*.52+np.array([110,91,62])*.48,ink)
        yy,xx=np.ogrid[y0:y1,0:N]
        inset=np.minimum(np.minimum(xx,N-1-xx),np.minimum(yy,N-1-yy))
        blend=np.clip((inset-34)/125,0,1)[...,None]
        ink=ink*blend+np.array([23,60,81])*(1-blend)
        relief.paste(Image.fromarray(np.clip(ink,0,255).astype('uint8')), (0,y0))
    for i,material in enumerate(materials):
        # Alpha-only inputs allow the renderer to blend original ground artwork in world space.
        mask = Image.new('LA',material.size, (255,255))
        mask.putalpha(material)
        mask.save(dest/f'cover-{i}.png',optimize=True)
    for level in range(5):
        side=TILE*2**level
        layer=relief if side==N else relief.resize((side,side),Image.Resampling.LANCZOS)
        target=dest/'terrain'/str(level)
        target.mkdir(parents=True,exist_ok=True)
        for j in range(2**level):
            for i in range(2**level):
                layer.crop((i*TILE,j*TILE,(i+1)*TILE,(j+1)*TILE)).save(target/f'{i}-{j}.webp',quality=87,method=3)
    (dest/'regions.json').write_text(json.dumps(labels,separators=(',',':')))


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('source',type=Path)
    args.add_argument('destination',type=Path)
    cfg=args.parse_args()
    render(cfg.source,cfg.destination)
