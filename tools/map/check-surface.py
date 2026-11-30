"""Verify shipped Gateway scenery against the captured water surface and reported sites."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image

EDGE = 614400
NATURAL_TILE = 76800
STRUCTURE_TILE = 4800
PIXEL = 12.5
RECORD = np.dtype([('x', '<u2'), ('y', '<u2'), ('appearance', 'u1', (4,)), ('view', '<u2')])


def clearance(surface, x, y):
    u = np.clip((x + EDGE) / 150, 0, surface.shape[1] - 1.001)
    v = np.clip((y + EDGE) / 150, 0, surface.shape[0] - 1.001)
    col, row = u.astype(int), v.astype(int)
    dx, dy = u - col, v - row
    upper = surface[row, col] * (1 - dx) + surface[row, col+1] * dx
    lower = surface[row+1, col] * (1 - dx) + surface[row+1, col+1] * dx
    return upper * (1 - dy) + lower * dy


def verify(capture, assets):
    field = np.load(capture / 'dry-clearance-cm.npy', mmap_mode='r')
    survey = json.loads((assets / 'survey.json').read_text())
    natural_count = 0
    views = json.loads((assets / 'canopies.json').read_text())
    for page in sorted({v[0] for v in views if v}):
        with Image.open(assets / 'canopies' / f'{page}.webp') as sheet:
            alpha=sheet.getchannel('A')
            for _,x,y,w,h in (v for v in views if v and v[0]==page):
                if x+w>sheet.width or y+h>sheet.height or not alpha.crop((x,y,x+w,y+h)).getbbox():
                    raise ValueError(f'Invalid canopy in sheet {page}')
    for key in survey['detailTiles']:
        tx, ty = key % 16, key // 16
        records = np.fromfile(assets / 'detail' / f'{tx}-{ty}.bin', dtype=RECORD)
        role=records['appearance'][:,0]
        if np.any(((role>=4) & (role<=8)) != (records['view']>0)) or np.any(records['view']>=len(views)):
            raise ValueError(f'Incorrect canopy reference in tile {tx}-{ty}')
        if np.any(records['appearance'][:,0] == 3):
            raise ValueError(f'Legacy rock illustration in tile {tx}-{ty}')
        x = (tx + records['x'] / 65535) * NATURAL_TILE - EDGE
        y = (ty + records['y'] / 65535) * NATURAL_TILE - EDGE
        if np.any(clearance(field, x, y) <= 0):
            raise ValueError(f'Wet scenery anchor in tile {tx}-{ty}')
        natural_count += len(records)
    if natural_count != sum(survey['types'].values()):
        raise ValueError('Packed feature count differs from survey')

    levels = json.loads((assets / 'structure-tiles.json').read_text())
    pixel_count = 0
    # Locations independently registered from the two reported screenshots in this build.
    sites = [(182132, -326155), (183259, -352448), (318768, -345122)]
    facility = (500096, -298174)
    facility_seen = False
    for key in levels[-1]:
        tx, ty = key % 256, key // 256
        with Image.open(assets / 'structures' / '8' / f'{tx}-{ty}.webp') as image:
            row, col = np.nonzero(np.asarray(image.convert('RGBA'))[:, :, 3])
        x = tx * STRUCTURE_TILE - EDGE + (col + 0.5) * PIXEL
        y = ty * STRUCTURE_TILE - EDGE + (row + 0.5) * PIXEL
        if np.any(clearance(field, x, y) <= 0):
            raise ValueError(f'Wet architecture pixel in tile {tx}-{ty}')
        pixel_count += len(col)
        if survey['build'] == 26990233:
            for sx, sy in sites:
                if np.any((abs(x-sx) < 4000) & (abs(y-sy) < 4000)):
                    raise ValueError(f'Unexpected structure at a reported false footprint near {sx}, {sy}')
            facility_seen |= bool(np.any((abs(x-facility[0]) < 9000) & (abs(y-facility[1]) < 9000)))
    if survey['build'] == 26990233 and not facility_seen:
        raise ValueError('Known surface facility is missing')
    print(f'Checked {natural_count:,} scenery anchors and {pixel_count:,} visible structure pixels.')
    geology = json.loads((assets / 'geology-tiles.json').read_text())
    rock_pixels = 0
    for z, level in enumerate(geology):
        side=2**z
        found=set()
        for group in (assets/'geology'/str(z)).glob('*.bin'):
            gx, gy = map(int,group.stem.split('-'))
            blob=group.read_bytes()
            offsets=struct.unpack_from('<17I',blob)
            if offsets[0]!=68 or offsets[-1]!=len(blob) or list(offsets)!=sorted(offsets):
                raise ValueError(f'Invalid geology group {group}')
            for slot,(start,end) in enumerate(zip(offsets,offsets[1:])):
                if start==end:continue
                tx,ty=gx*4+slot%4,gy*4+slot//4
                found.add(ty*side+tx)
                with Image.open(BytesIO(blob[start:end])) as tile:
                    if tile.size!=(384,384) or tile.format!='WEBP':
                        raise ValueError(f'Invalid rock image in {group}')
                    if z!=len(geology)-1:continue
                    y,x=np.nonzero(np.asarray(tile.convert('RGBA'))[:,:,3])
                step=2*EDGE/(side*384)
                if np.any(clearance(field,(tx*384+x+.5)*step-EDGE,(ty*384+y+.5)*step-EDGE)<=0):
                    raise ValueError(f'Wet rock pixel at {tx}-{ty}')
                rock_pixels+=len(x)
        if found!=set(level):
            raise ValueError(f'Geology manifest differs from the packaged tiles at level {z}')
    if not rock_pixels:raise ValueError('Missing exposed rock')
    print(f'Checked {rock_pixels:,} exposed rock pixels against the water surface.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('surface_capture', type=Path)
    cli.add_argument('map_assets', type=Path)
    args = cli.parse_args()
    verify(args.surface_capture, args.map_assets)
