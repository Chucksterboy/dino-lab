"""Verify shipped Gateway scenery against the captured water surface and reported sites."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import runpy
import struct

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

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


def expected_wet_spans(capture, field):
    """Project bridge, quay and fence triangles independently at the shipped pixel centres."""
    packer = runpy.run_path(str(Path(__file__).with_name('pack-gateway.py')))
    keys = json.loads((capture / 'keys.json').read_text())
    names = json.loads(Path(__file__).with_name('waterfront.json').read_text())
    bridge_ids = [keys.index(name) for name in names]
    rows = np.memmap(capture / 'world.bin', dtype=packer['PLACEMENT'], mode='r')
    ground = np.load(capture / 'ground-cm.npy', mmap_mode='r')
    expected = {}
    for mesh in bridge_ids:
        with (capture / 'meshes' / f'{mesh}.bin').open('rb') as f:
            n, indices = struct.unpack('<ii', f.read(8))
            vertices = np.fromfile(f, '<f4', n*3).reshape(-1, 3)
            faces = np.fromfile(f, '<i4', indices).reshape(-1, 3)
        transforms = rows['v'][rows['mesh'] == mesh].astype(float)
        for v, rotation in zip(transforms, packer['rotation'](transforms[:, 3:7])):
            points = (vertices*v[7:]) @ rotation.T + v[:3]
            points[:, :2] = (points[:, :2] + EDGE)/PIXEL - .5
            left, top = np.ceil(points[:, :2].min(axis=0)).astype(int)
            right, bottom = np.floor(points[:, :2].max(axis=0)).astype(int)
            yy, xx = np.ogrid[top:bottom+1, left:right+1]
            x, y = (xx+.5)*PIXEL-EDGE, (yy+.5)*PIXEL-EDGE
            dry = clearance(field, x, y)
            if np.all(dry > .001):
                continue
            water = clearance(ground, x, y) - dry
            span = np.zeros(dry.shape, dtype=bool)
            for a, b, c in points[faces]:
                u, w = b-a, c-a
                det = u[0]*w[1]-u[1]*w[0]
                if abs(det) < .00001:
                    continue
                x0, y0 = np.ceil(np.minimum(np.minimum(a[:2], b[:2]), c[:2])).astype(int)
                x1, y1 = np.floor(np.maximum(np.maximum(a[:2], b[:2]), c[:2])).astype(int)
                if x0 > x1 or y0 > y1:
                    continue
                region = np.s_[y0-top:y1-top+1, x0-left:x1-left+1]
                dx, dy = xx[:, x0-left:x1-left+1]-a[0], yy[y0-top:y1-top+1]-a[1]
                s, t = (dx*w[1]-dy*w[0])/det, (u[0]*dy-u[1]*dx)/det
                span[region] |= (s >= 0) & (t >= 0) & (s+t <= 1) & (a[2]+s*u[2]+t*w[2] > water[region])
            row, col = np.nonzero(span & (dry <= .001))
            row, col = row+top, col+left
            tiles = (row//384)*256 + col//384
            for key in np.unique(tiles):
                if key not in expected:
                    expected[key] = np.zeros((384, 384), dtype=bool)
                selected = tiles == key
                expected[key][row[selected]%384, col[selected]%384] = True
    return expected


def check_river_drops(field):
    # Each reach includes wet points on both sides and a point in the former gap.
    # Coordinates are Unreal X/Y in cm. Several distinct drops share a landmark.
    crossings = [
        ('South Plains', (-189096, 192389), (-190000, 197687), (-191594, 202080)),
        ('Forks Pond river', (207402, -150925), (209871, -150925), (212998, -150925)),
        ('Fall above the bridge', (363130, -253996), (363069, -252690), (363130, -251432)),
        ('Plains River', (372610, -298909), (374782, -302049), (379413, -304927)),
        ('Cascades Bridge', (146250, -205350), (148950, -200700), (153750, -195900)),
        ('Cascades Bridge', (202650, -168750), (199200, -173400), (194850, -174300)),
        ('Hollow Falls', (356850, -196500), (349500, -192300), (343050, -197250)),
        ('Hollow Falls', (363900, -188700), (361500, -180450), (355650, -178950)),
        ('Hollow Falls', (325350, -165450), (325050, -177750), (334200, -188100)),
        ('Hollow Falls', (343200, -170250), (351300, -165000), (359700, -162300)),
        ('Hollow Falls', (350700, -150750), (347850, -150000), (348900, -151500)),
        ('Hollow Falls', (346350, -144450), (344850, -147750), (344100, -150450)),
        ('Hollow Falls', (346350, -144450), (350400, -140400), (353250, -141000)),
        ('Hollow Falls', (358650, -130350), (355650, -125700), (352500, -127200)),
        ('Hollow Falls Bridge', (346650, -123450), (350700, -125400), (352500, -127200)),
        ('Hollow Falls Bridge', (327150, -123600), (330600, -123450), (333900, -127500)),
        ('North Bridge', (364350, -266700), (364950, -264900), (365400, -262350)),
        ('Plains River', (368100, -289350), (366600, -285750), (367050, -283200)),
        ('South Plains', (-197400, 235200), (-195150, 232050), (-193350, 229050)),
        ('Water Access', (126150, -223500), (129000, -220050), (130800, -217200)),
    ]
    for name, *world in crossings:
        points = np.rint((np.asarray(world)+EDGE)/150).astype(int)
        # Include the channel bend around the rock island at Hollow Falls.
        margin = 20
        x0, y0 = points.min(axis=0)-margin
        x1, y1 = points.max(axis=0)+margin+1
        channel = Image.fromarray((field[y0:y1, x0:x1] < 0).astype('uint8')).copy()
        local = [tuple(p) for p in points-[x0, y0]]
        if channel.getpixel(local[0]) == 1:
            ImageDraw.floodfill(channel, local[0], 2)
        if any(channel.getpixel(p) != 2 for p in local):
            x, y = world[1]
            raise ValueError(f'Interrupted river near {name} at latitude {y}, longitude {x}')
    print(f'Checked local water continuity at all {len(crossings)} reported drops.')


def verify(capture, assets):
    field = np.load(capture / 'dry-clearance-cm.npy', mmap_mode='r')
    survey = json.loads((assets / 'survey.json').read_text())
    if survey['build'] in (26990233, 27525491):
        check_river_drops(field)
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
        if np.any((role != 0) & ((role < 4) | (role > 8))):
            raise ValueError(f'Unexpected scenery symbol in tile {tx}-{ty}')
        x = (tx + records['x'] / 65535) * NATURAL_TILE - EDGE
        y = (ty + records['y'] / 65535) * NATURAL_TILE - EDGE
        if np.any(clearance(field, x, y) <= 0):
            raise ValueError(f'Wet scenery anchor in tile {tx}-{ty}')
        natural_count += len(records)
    if natural_count != sum(survey['types'].values()):
        raise ValueError('Packed feature count differs from survey')
    if survey['build'] == 27525491:
        trunk = np.dtype([('x','<u2'),('y','<u2'),('species','u1')])
        path = assets/'sharpening.bin'
        if path.stat().st_size % trunk.itemsize:
            raise ValueError('Incomplete sharpening tree record')
        trees = np.fromfile(path,dtype=trunk)
        if set(trees['species'])!={1,2,3} or np.any(trees['x'][1:]<trees['x'][:-1]):
            raise ValueError('Missing or misordered sharpening trees')
        x, y = (trees[k] * (2*EDGE/65535) - EDGE for k in ('x','y'))
        if np.any(clearance(field,x,y)<=0):
            raise ValueError('A sharpening tree marker lies in water')
        print(f'Checked {len(trees):,} dry trunk markers.')

    levels = json.loads((assets / 'structure-tiles.json').read_text())
    pixel_count = 0
    wet_spans = expected_wet_spans(capture, field)
    wet_count = 0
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
        wet = clearance(field, x, y) <= .001
        expected = wet_spans.pop(key, None)
        if expected is not None or wet.any():
            actual = np.zeros((384, 384), dtype=bool)
            actual[row[wet], col[wet]] = True
            # Account for subpixel placement rounding at triangle edges in the C# raster.
            def expanded(mask):
                return np.asarray(Image.fromarray(mask.astype('uint8')).filter(ImageFilter.MaxFilter(3))) != 0
            if expected is None or not actual.any() or (actual & ~expanded(expected)).any() or (expected & ~expanded(actual)).any():
                raise ValueError(f'Architecture over water differs from the placed crossing geometry at {tx}-{ty}')
            wet_count += int(wet.sum())
        pixel_count += len(col)
        if survey['build'] in (26990233, 27525491):
            for sx, sy in sites:
                if np.any((abs(x-sx) < 4000) & (abs(y-sy) < 4000)):
                    raise ValueError(f'Unexpected structure at a reported false footprint near {sx}, {sy}')
            facility_seen |= bool(np.any((abs(x-facility[0]) < 9000) & (abs(y-facility[1]) < 9000)))
    if survey['build'] in (26990233, 27525491) and not facility_seen:
        raise ValueError('Known surface facility is missing')
    if wet_spans:
        raise ValueError(f'Missing bridge deck tiles: {sorted(wet_spans)}')
    print(f'Checked {natural_count:,} scenery anchors and {pixel_count:,} structure pixels, including {wet_count:,} waterfront pixels above water.')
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
