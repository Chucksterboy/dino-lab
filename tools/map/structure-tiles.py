"""Prepare cartographic colours and package the surveyed architecture as sparse map tiles."""
import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import struct

import numpy as np
from PIL import Image


def palette(name):
    # Keep the dome frame, but let the survey show the paths and water under the glass.
    if name in ('SM_Dome_Wall_Sloped_Glass', 'SM_Dome_Ceilling_Glass'):
        return None
    key=name.lower()
    for pattern, rgb in [
        ('glass|skylight',(101,175,182)),('road_line_yellow',(224,183,85)),('road_line',(216,213,188)),
        ('asphalt|road',(98,110,111)),('concrete|floor|pavement',(169,164,149)),('door|gate',(227,166,77)),
        ('pallet|wood|crate',(172,137,91)),('container',(95,145,149)),('barrel_red',(169,88,72)),
        ('metal|vent|pipe',(136,155,154)),('roof|ceiling',(178,128,91)),('wall|fence',(119,142,137))]:
        if re.search(pattern,key):
            return rgb
    return (123,145,143)


def pack_groups(pyramid, destination, z, tiles):
    """Group 4×4 neighbouring WebPs so a close-up pan can reuse a single local read."""
    side = 2**z
    groups = {}
    for tile in tiles:
        x, y = tile % side, tile // side
        slots = groups.setdefault((x//4, y//4), [b'']*16)
        slots[(y%4)*4 + x%4] = (pyramid / str(z) / f'{x}-{y}.webp').read_bytes()
    target = destination / 'geology' / str(z)
    target.mkdir(parents=True, exist_ok=True)
    for (x, y), slots in groups.items():
        offsets = [17*4]
        for slot in slots:
            offsets.append(offsets[-1] + len(slot))
        (target / f'{x}-{y}.bin').write_bytes(struct.pack('<17I', *offsets) + b''.join(slots))


def pack(source, destination, geology=False):
    folder=source/('geology-raster' if geology else 'architecture-raster')
    pyramid=source/'geology-pyramid' if geology else destination/'structures'
    ids=json.loads((folder/'tiles.json').read_text())
    shade=np.load(source/'rock-shade.npy',mmap_mode='r') if geology else None
    highest=7 if geology else 8
    levels=[[] for _ in range(highest+1)]
    for z in range(highest,-1,-1):
        n=2**z
        target=pyramid/str(z)
        target.mkdir(parents=True,exist_ok=True)
        if z<highest:
            children=set(levels[z+1])
            ids=sorted({(i%(2*n)//2) + (i//(2*n)//2)*n for i in children})
        def write_tile(i):
            x,y=i%n,i//n
            if z==highest:
                tile=Image.frombytes('RGBA',(384,384),(folder/f'{i}.rgba').read_bytes())
                if geology:
                    # World-space bilinear samples keep crevice shadows continuous at tile edges.
                    u=np.minimum(x*64+(np.arange(384)+.5)/6,8190.999)
                    v=np.minimum(y*64+(np.arange(384)+.5)/6,8190.999)[:,None]
                    ix,iy=u.astype(int),v.astype(int)
                    dx,dy=u-ix,v-iy
                    light=((1-dy)*((1-dx)*shade[iy,ix]+dx*shade[iy,ix+1])
                           +dy*((1-dx)*shade[iy+1,ix]+dx*shade[iy+1,ix+1]))/200
                    rgba=np.array(tile)
                    rgba[:,:,:3]=np.rint(rgba[:,:,:3]*light[:,:,None]).clip(0,255).astype('uint8')
                    tile=Image.fromarray(rgba)
            else:
                tile=Image.new('RGBA',(768,768))
                for j in range(2):
                    for k in range(2):
                        xx,yy=x*2+k,y*2+j
                        if xx+yy*n*2 in children:
                            with Image.open(pyramid/str(z+1)/f'{xx}-{yy}.webp') as child:
                                tile.paste(child,(384*k,384*j))
                tile=tile.resize((384,384),Image.Resampling.LANCZOS)
                if not tile.getbbox():return None
            tile.save(target/f'{x}-{y}.webp',quality=89,method=3)
            return i
        with ThreadPoolExecutor(max_workers=6) as pool:
            levels[z]=[i for i in pool.map(write_tile,ids) if i is not None]
        if geology:
            pack_groups(pyramid,destination,z,levels[z])
        print(z,len(levels[z]),flush=True)
    manifest='geology-tiles.json' if geology else 'structure-tiles.json'
    (destination/manifest).write_text(json.dumps(levels,separators=(',',':')))


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('surface',type=Path)
    cli.add_argument('destination',type=Path)
    cli.add_argument('--palette',action='store_true')
    cli.add_argument('--geology',action='store_true')
    opts=cli.parse_args()
    if opts.palette:
        catalog=json.loads((opts.surface/'catalog.json').read_text())
        (opts.surface/'building-colors.json').write_text(json.dumps([
            palette(m['name']) if m and m['geometry'] else None for m in catalog]))
    else:
        pack(opts.surface,opts.destination,opts.geology)
