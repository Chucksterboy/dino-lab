"""Project Gateway's placed waterfall faces and adjoining river ledges onto its landscape grid."""
import argparse
import json
from pathlib import Path
import runpy
import struct

import numpy as np


def project(source):
    packer = runpy.run_path(str(Path(__file__).with_name('pack-gateway.py')))
    relief = runpy.run_path(str(Path(__file__).with_name('render-gateway.py')))
    n, step, edge = relief['N'], relief['STEP'], relief['EDGE']
    folder = source / 'waterfalls'
    models = json.loads((folder / 'models.json').read_text())
    placements = np.memmap(source / 'world.bin', dtype=packer['PLACEMENT'], mode='r')
    water = np.full((n, n), -np.inf, dtype='f')
    falls = np.full_like(water, -np.inf)
    count = 0
    for key, model in models.items():
        with (folder / f'{key}.mesh').open('rb') as stream:
            nv, ni = struct.unpack('<ii', stream.read(8))
            vertices = np.fromfile(stream, '<f4', 3*nv).reshape(-1, 3)
            indices = np.fromfile(stream, '<i4', ni)
        sections = []
        for section in model['sections']:
            material = model['materials'][section['MaterialIndex']]
            if not material.startswith('MI_Water') or 'Underside' in material:
                continue
            start = section['FirstIndex']
            faces = indices[start:start+3*section['NumTriangles']].reshape(-1, 3)
            sections.append((faces, material.startswith('MI_Waterfall')))
        if not sections:
            continue
        instances = placements['v'][placements['mesh'] == int(key)].astype(float)
        for v, rotation in zip(instances, packer['rotation'](instances[:, 3:7])):
            points = (vertices*v[7:]) @ rotation.T + v[:3]
            points[:, :2] = (points[:, :2]+edge)/step
            for faces, is_fall in sections:
                # Vectorize bounds first. Subpixel faces often cover no landscape samples.
                triangles = points[faces]
                lo = np.maximum(0, np.ceil(triangles[:, :, :2].min(axis=1)).astype(int))
                hi = np.minimum(n-1, np.floor(triangles[:, :, :2].max(axis=1)).astype(int))
                a = triangles[:, 0]
                u, w = triangles[:, 1]-a, triangles[:, 2]-a
                det = u[:, 0]*w[:, 1] - u[:, 1]*w[:, 0]
                for i in np.flatnonzero(np.all(lo <= hi, axis=1) & (abs(det) > 1e-10)):
                    x0, y0 = lo[i]
                    x1, y1 = hi[i]+1
                    dx = np.arange(x0, x1)-a[i, 0]
                    dy = np.arange(y0, y1)[:, None]-a[i, 1]
                    s = (dx*w[i, 1]-dy*w[i, 0])/det[i]
                    t = (u[i, 0]*dy-u[i, 1]*dx)/det[i]
                    inside = (s >= -1e-6) & (t >= -1e-6) & (s+t <= 1+1e-6)
                    z = a[i, 2]+s*u[i, 2]+t*w[i, 2]
                    target = falls if is_fall else water
                    block = target[y0:y1, x0:x1]
                    np.maximum(block, z, where=inside, out=block)
            count += 1
    np.maximum(water, falls, out=water)
    samples = np.flatnonzero(np.isfinite(water)).astype('int32')
    if not len(samples):
        raise ValueError('No placed water surfaces projected onto Gateway')
    np.savez_compressed(folder/'surface.npz', samples=samples, water=water.flat[samples], falls=falls.flat[samples])
    print(f'Projected {count} water placements onto {len(samples):,} landscape samples.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('surface', type=Path)
    project(parser.parse_args().surface)
