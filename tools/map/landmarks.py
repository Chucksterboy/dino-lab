"""Register NERF community place names to Gateway world coordinates and check physical anchors."""
import argparse
import json
from pathlib import Path
import re
import runpy

import numpy as np


def export(registry, surface, destination):
    packer = runpy.run_path(str(Path(__file__).with_name('pack-gateway.py')))
    keys = json.loads((surface/'keys.json').read_text())
    catalog = json.loads((surface/'catalog.json').read_text())
    rows = np.memmap(surface/'world.bin', packer['PLACEMENT'], mode='r')
    bridge_ids = [i for i,k in enumerate(keys) if k.endswith('/SM_Bridge_Heavy.SM_Bridge_Heavy')]
    bridge_rows = rows[np.isin(rows['mesh'], bridge_ids)]
    v = bridge_rows['v']
    orig = np.array([catalog[i]['origin'] for i in bridge_rows['mesh']])
    bridges = (v[:,:3] + np.einsum('nij,nj->ni', packer['rotation'](v[:,3:7]), orig*v[:,7:10]))[:,:2]
    dry = np.load(surface/'dry-clearance-cm.npy', mmap_mode='r')
    # NERF publishes percentages with north increasing; Unreal latitude increases south.
    matrix = np.array([[.00053405, .0900116], [-.0895386, .00024415]])
    pattern = r'\{id:"gw-\d+",category:"([^"]+)",text:"([^"]+)",mapX:([\d.]+),mapY:([\d.]+)'
    places = []
    for group, name, east, north in re.findall(pattern, registry.read_text(encoding='utf-8')):
        name = ' '.join(name.split())
        coord = np.linalg.solve(matrix, [float(east)-45.514, float(north)-45.703])[::-1]*1000
        kind = 'region' if group=='regions' else 'water' if group=='lakes' else 'landmark'
        zoom = 2 if kind=='region' else 3 if 'Lake' in name or 'River' in name else 4
        if 'Bridge' in name:
            dist = np.linalg.norm(bridges-coord, axis=1)
            near = bridges[dist < 3000]
            if not len(near):
                raise ValueError(f'Missing placed bridge at {name}')
            coord = near.mean(axis=0)
        if name.startswith('VC ') or 'Puddle' in name or 'Tunnel' in name:
            zoom = 7
        if kind=='water' and not (name.startswith('VC ') or name=='Volcano Chamber'):
            # Move a community label on a bank to nearby mapped water. Omit an uncorroborated pond.
            if packer['sample'](dry, coord[None])[0]>=0:
                col,row = np.rint((coord+614400)/150).astype(int)
                reach = 60
                jj,ii = np.nonzero(dry[row-reach:row+reach+1,col-reach:col+reach+1] < -10)
                if not len(ii):
                    continue
                delta = np.column_stack((ii-reach,jj-reach))
                offset = delta[np.argmin((delta**2).sum(axis=1))]
                coord = (np.array([col,row])+offset)*150-614400
        places.append({'name':name, 'kind':kind, 'minZoom':zoom,
                       'x':int(round(coord[0])), 'y':int(round(coord[1]))})
    if not places:
        raise ValueError('Could not read the landmark registry')
    # The patch added three entrance complexes. Register labels on the actual
    # paired frames, including the enclosure gate by the new riverside stairs.
    for label, mesh, anchor in [
        ('Dome', 'SM_Dome_Ceilling_Glass', (-40600,114000)),
        ('Dome North Gate', 'SM_Dome_Transportation_Area_L_Door_Frame', (-23200,49000)),
        ('Dome Lower Gate', 'SM_Dome_Transportation_Area_L_Door_Frame', (-99400,149500)),
        ('Dome River Gate', 'SM_Enclosure_Gate_Frame', (-84200,69450)),
    ]:
        index, = [i for i,k in enumerate(keys) if k.endswith('.'+mesh)]
        placed = rows['v'][rows['mesh']==index]
        origins = np.asarray(catalog[index]['origin']) * placed[:,7:10]
        centers = placed[:,:3] + np.einsum('nij,nj->ni',packer['rotation'](placed[:,3:7]),origins)
        near = centers[np.linalg.norm(centers[:,:2]-anchor,axis=1)<1500]
        is_dome = label=='Dome'
        if len(near) != (1 if is_dome else 2):
            raise ValueError(f'Check the placed geometry at {label}')
        x,y = near[:,:2].mean(axis=0)
        places.append({'name':label,'kind':'region' if is_dome else 'landmark',
                       'minZoom':2 if is_dome else 5,'x':round(x),'y':round(y)})
    destination.write_text(json.dumps(sorted(places,key=lambda p:p['minZoom']),separators=(',',':'))+'\n')
    print(f'{len(places)} named locations')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for name in ('registry','surface','output'):
        cli.add_argument(name,type=Path)
    args=cli.parse_args()
    export(args.registry,args.surface,args.output)
