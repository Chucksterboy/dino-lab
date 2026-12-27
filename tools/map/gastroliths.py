"""Turn Gateway's collision material grid into an offline, zoomable gravel layer."""
import argparse
import json
from pathlib import Path

import numpy as np


def exposed_gravel(capture):
    surface = capture / 'surface'
    raw = np.fromfile(capture / 'gravel.u8', dtype=np.uint8).reshape(8128, 8128)
    mask = np.pad(raw == 1, 32)
    y, x = np.nonzero(mask)
    # The shoreline is sampled at vertices. Test the centre of each collision quad.
    bank = np.load(surface / 'bank-cm.npy', mmap_mode='r')
    mask[y, x] = (bank[y, x] + bank[y + 1, x] + bank[y, x + 1] + bank[y + 1, x + 1]) > 0
    print('Dry gravel cells:', mask.sum())
    for layer, grid in [('geology', 128), ('architecture', 256)]:
        folder = surface / (layer + '-raster')
        side = len(mask) // grid
        stride = 384 // side
        for tile in json.loads((folder / 'tiles.json').read_text()):
            left, top = tile % grid * side, tile // grid * side
            block = mask[top:top + side, left:left + side]
            if not block.any():
                continue
            # Reject buried ground only where the mesh covers all four centre samples.
            alpha = np.fromfile(folder / f'{tile}.rgba', 'u1').reshape(side, stride, side, stride, 4)
            mid = slice(stride // 2 - 1, stride // 2 + 1)
            block[alpha[:, mid, :, mid, 3].all(axis=(1, 3))] = False
        print(f'After {layer}:', mask.sum())
    return mask


def rings(mask, step):
    """Follow exposed edges clockwise, preserving holes and point contacts."""
    if step > 1:
        side = len(mask) // step
        mask = mask.reshape(side, step, side, step).any(axis=(1, 3))
    edges = {}
    # The atlas margin is empty, so rolling a neighbour across it is safe.
    for dx, dy, axis, offset, delta in [
        (0, 0, 0, 1, (1, 0)), (1, 0, 1, -1, (0, 1)),
        (1, 1, 0, -1, (-1, 0)), (0, 1, 1, 1, (0, -1)),
    ]:
        y, x = np.nonzero(mask & ~np.roll(mask, offset, axis))
        for vertex in zip((x + dx).tolist(), (y + dy).tolist()):
            edges.setdefault(vertex, []).append(delta)

    result = []
    area = 0
    starts = iter(edges.copy())
    while edges:
        start = next(v for v in starts if v in edges)
        x, y = start
        points = []
        previous = None
        while True:
            options = edges[x, y]
            if len(options) == 2 and previous:
                dx, dy = previous
                delta = (-dy, dx)
                options.remove(delta)
            else:
                delta = options.pop()
            if not options:
                del edges[x, y]
            if previous != delta:
                points.append((x * step, y * step))
            previous = delta
            dx, dy = delta
            area += x * dy
            x, y = x + dx, y + dy
            if (x, y) == start:
                break

        xs, ys = zip(*points)
        path = [f'M{xs[0]} {ys[0]}']
        for (x, y), (u, v) in zip(points, points[1:]):
            path.append(f'h{u-x}' if y == v else f'v{v-y}')
        result.append([min(xs), min(ys), max(xs), max(ys), ''.join(path) + 'Z'])
    if area != mask.sum():
        raise ValueError('Gravel outline area does not match the collision grid')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('capture', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    gravel = exposed_gravel(args.capture)
    layers = {step: rings(gravel, step) for step in (1, 4, 8)}
    (args.destination / 'gastroliths.json').write_text(json.dumps(layers, separators=(',', ':')), encoding='utf8')
