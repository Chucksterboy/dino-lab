"""Carry the atlas forest-floor shading forward where Gateway tree placements changed."""
import argparse
import json
from pathlib import Path
import runpy

import cv2
import numpy as np
from PIL import Image

packer = runpy.run_path(str(Path(__file__).with_name('pack-gateway.py')))


def shade(survey, side):
    surface = survey / 'surface'
    catalog = json.loads((surface / 'catalog.json').read_text())
    trees = np.array([bool(m and not m['human'] and
                           packer['category'](m['name']) in ('conifer', 'tree', 'palm')) for m in catalog])
    rows = np.memmap(surface / 'world.bin', packer['PLACEMENT'], mode='r')
    xy = rows['v'][trees[rows['mesh']], :2]
    bins = np.floor((xy / packer['SPAN'] + .5) * side).astype(int)
    x, y = bins[np.all((bins >= 0) & (bins < side), axis=1)].T
    count = np.bincount(x + y * side, minlength=side**2).reshape(side, side).astype('f')
    # A broad soft shadow under stands of trees. Saturate dense forests instead
    # of letting overlapping crowns darken the terrain without limit.
    density = cv2.GaussianBlur(count, (0, 0), 1.4)
    return 255 * (1 - np.exp(-.45 * density))


def refresh(previous, current):
    # Apply only the change, preserving the existing atlas palette elsewhere.
    if previous.resolve() == current.resolve():
        raise ValueError('Supply two different surveys')
    with Image.open(previous / 'forest-density.png') as image:
        baseline = np.asarray(image.convert('L'))
    side = baseline.shape[0]
    delta = shade(current, side) - shade(previous, side)
    result = np.clip(np.rint(baseline + delta), 0, 255).astype('uint8')
    Image.fromarray(result).save(current / 'forest-density.png')
    print(f'Adjusted {np.count_nonzero(result != baseline)} forest-floor samples')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('previous', type=Path)
    cli.add_argument('current', type=Path)
    args = cli.parse_args()
    refresh(args.previous, args.current)
