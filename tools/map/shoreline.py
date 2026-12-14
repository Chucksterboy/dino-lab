"""Trace Gateway's dry land at the native terrain and water-surface intersection."""
import argparse
import importlib.util
import json
from pathlib import Path

import contourpy
import cv2
import numpy as np


def write_shoreline(source, destination):
    spec = importlib.util.spec_from_file_location('gateway_relief', Path(__file__).with_name('render-gateway.py'))
    relief = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(relief)
    height = relief.load_fields(source)
    water, _, _, _ = relief.water_surface(source, height)
    ground = (height.astype('f') - 32768) * (500 / 128) + 98511
    clearance = ground - water
    np.save(source/'surface'/'ground-cm.npy',ground)
    np.save(source/'surface'/'dry-clearance-cm.npy',clearance)
    side = relief.TILE
    tiles = []
    # The water colour raster samples pixel centres, while the elevations are
    # registered at vertices. Keep the land clip inside both shorelines. Limit
    # extreme jumps at falls so a single steep sample doesn't leave a sawtooth.
    bounded = np.clip(clearance,-150,150)
    smooth = cv2.GaussianBlur(bounded,(5,5),.85)
    centred = cv2.blur(bounded,(2,2),anchor=(1,1))
    bank = np.minimum(np.minimum(bounded,centred),smooth)
    np.save(source/'surface'/'bank-cm.npy',bank)
    padded = np.pad(bank,((0,1),(0,1)),mode='edge')
    for y in range(16):
        for x in range(16):
            block = padded[y*side:y*side+side+1,x*side:x*side+side+1]
            if block.min() >= 0:
                tiles.append(True)
                continue
            if block.max() < 0:
                tiles.append(False)
                continue
            # Outer rings and oppositely wound holes also preserve islands inside lakes.
            generator = contourpy.contour_generator(z=block,fill_type='OuterOffset')
            polygons, offsets = generator.filled(0,1.e10)
            paths = []
            for polygon, ends in zip(polygons,offsets):
                for start,end in zip(ends[:-1],ends[1:]):
                    points=np.rint(polygon[start:end]*32).astype(int)
                    points=points[np.any(points != np.roll(points,1,axis=0),axis=1)]
                    if len(points)<3:continue
                    before=points-np.roll(points,1,axis=0)
                    after=np.roll(points,-1,axis=0)-points
                    points=points[before[:,0]*after[:,1]!=before[:,1]*after[:,0]]
                    if len(points)>=3:
                        paths.append('M'+' '.join(f'{a} {b}' for a,b in points)+'Z')
            tiles.append(''.join(paths))
    (destination/'shoreline.json').write_text(json.dumps({'units':side*32,'tiles':tiles},separators=(',',':')))
    print('Shoreline tiles:',sum(t is True for t in tiles),'land,',sum(t is False for t in tiles),'water,',sum(isinstance(t,str) for t in tiles),'coastal or inland water')


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('capture',type=Path)
    cli.add_argument('map_assets',type=Path)
    args=cli.parse_args()
    write_shoreline(args.capture,args.map_assets)
