"""Shade mountain relief using slopes, ridge curvature and shelter from the native height field."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


def build(surface, assets):
    elevation = np.load(surface / 'ground-cm.npy', mmap_mode='r')
    water = np.load(surface / 'dry-clearance-cm.npy', mmap_mode='r')
    visible = elevation.copy()
    rock_dir = surface / 'geology-raster'
    for tile in json.loads((rock_dir/'tiles.json').read_text()):
        x,y=tile%128*64,tile//128*64
        block=visible[y:y+64,x:x+64]
        np.maximum(block,np.fromfile(rock_dir/f'{tile}.heights','<f4').reshape(64,64),out=block)
    rock_shade = np.full(elevation.shape,200,dtype='uint8')
    target = assets / 'uplands' / '4'
    target.mkdir(exist_ok=True, parents=True)
    tiles = []
    for ty in range(16):
        for tx in range(16):
            y = np.arange(ty*512, (ty+1)*512)[:, None]
            x = np.arange(tx*512, (tx+1)*512)[None, :]
            def height(dx=0, dy=0):
                return elevation[(y+dy).clip(0,8191), (x+dx).clip(0,8191)]
            h = height()
            if water[y,x].max()<=0:continue
            # Nearby topmost surfaces shelter a crevice from the sky and can cast a
            # shadow across neighbouring rock meshes. Measure across tile boundaries.
            def summit(dx=0,dy=0):
                return visible[(y+dy).clip(0,8191), (x+dx).clip(0,8191)]
            top=summit()
            shelter = np.zeros_like(h)
            windward = np.zeros_like(h)
            ledge = np.zeros_like(h)
            for step in (2,6,18,48):
                distance=step*150
                sides=[(summit(dx*step,dy*step)-top)/distance for dx,dy in ((1,0),(-1,0),(0,-1),(0,1))]
                shelter += sum(np.clip(s,0,1) for s in sides)/16
                ledge -= np.clip(sum(sides)*.25,-.5,.5)*.25
                windward=np.maximum(windward,(summit(-step,-step)-top)/(distance*np.sqrt(2)))
            shade=np.clip(1.035 + .30*ledge - .44*shelter - .24*np.clip(windward-.65,0,1),.57,1.16)
            rock_shade[ty*512:(ty+1)*512,tx*512:(tx+1)*512]=np.rint(shade*200).astype('uint8')
            # Elevation is in cm, with sea level at 20210 cm and samples 150 cm apart.
            if h.max() < 30210:
                continue
            sx = (height(1)-height(-1))/300
            sy = (height(0,1)-height(0,-1))/300
            slope = np.hypot(sx,sy)
            alpine = np.clip((h-30210)/15000, 0, 1)
            weight = alpine * np.clip((slope-.07)/.5, 0, 1) * (water[y,x] > 0)
            if weight.max() < .04:
                continue
            horizon = np.zeros_like(h)
            curvature = np.zeros_like(h)
            for step in (2, 8, 24, 64):
                distance = step*150
                horizon = np.maximum(horizon, (height(-step,-step)-h)/(distance*np.sqrt(2)))
                neighbours = (height(step)+height(-step)+height(0,step)+height(0,-step))*.25
                curvature += np.clip((h-neighbours)/distance, -.45, .45)
            norm = np.sqrt(1+sx*sx+sy*sy)
            old_light = .62 + .42*np.clip((-.52*sx-.64*sy+.92)/norm, -.27, 1.39)
            northwest_light = np.clip((.48*sx+.55*sy+.69)/norm, -.15, 1)
            new_light = (.69+.42*northwest_light + .16*curvature
                         - .17*np.clip(horizon-.35, 0, 1))
            ratio = np.clip(new_light/old_light, .56, 1.42)
            base = np.asarray(Image.open(assets / 'terrain' / '4' / f'{tx}-{ty}.webp').convert('RGB'))
            near_rock_shadow=np.minimum(1,shade)*alpine+(1-alpine)
            result = np.uint8(np.clip(np.rint(base*((1+weight*(ratio-1))*near_rock_shadow)[:,:,None]), 0, 255))
            Image.fromarray(result).save(target / f'{tx}-{ty}.webp', quality=90, method=4)
            tiles.append(ty*16+tx)
    (assets / 'uplands.json').write_text(json.dumps(tiles,separators=(',',':')))
    np.save(surface/'rock-shade.npy',rock_shade)
    print('Enhanced native mountain relief in', len(tiles), 'terrain tiles.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('surface', type=Path)
    cli.add_argument('assets', type=Path)
    args = cli.parse_args()
    build(args.surface,args.assets)
