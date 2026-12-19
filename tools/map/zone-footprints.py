"""Export the active boundary component of each named Gateway gameplay zone."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
import re

BIOMES = {'Swamp', 'Coastal', 'Grassland', 'Highland', 'Jungle', 'RiverDelta'}


def transform(props, point):
    loc = props.get('RelativeLocation', {})
    scale = props.get('RelativeScale3D', {})
    rotation = props.get('RelativeRotation', {})
    if any(abs(rotation.get(axis, 0)) > .001 for axis in ('Roll', 'Pitch')):
        raise ValueError('Nonplanar zone transform needs a 3D projection')
    angle = math.radians(rotation.get('Yaw', 0))
    x, y = (point[i] * scale.get(axis, 1) for i, axis in enumerate(('X', 'Y')))
    return (loc.get('X', 0) + x * math.cos(angle) - y * math.sin(angle),
            loc.get('Y', 0) + x * math.sin(angle) + y * math.cos(angle))


def export(capture, destination):
    zones = []
    for line in capture.read_text().splitlines():
        obj = json.loads(line)
        label = obj['label'].removeprefix('EPS_')
        # A standalone food actor within a zone is not a migration boundary.
        if (re.fullmatch(r'Swamp\d+_AdvancedFoodSpawner\d+', label) or
                re.fullmatch(r'Coastal\d+_AdvFoodSpawner_(?:Fireweed|MangoTree|CoconutTree)\d*', label)):
            continue
        if label.startswith('Patrol'):
            kind = 'patrol'
        elif label.startswith('Sanctuary_'):
            kind = 'sanctuary'
        elif re.sub(r'\d+$', '', label) in BIOMES:
            kind = 'migration'
        else:
            raise ValueError(f'Unrecognized zone {label}')
        components = {k: v.get('Properties', {}) for k, v in obj['components'].items()}
        shape, = [k for k in ('Box', 'Sphere', 'AreaSpline') if components[k].get('bVisible', True)]
        component = components[shape]
        root = components['SceneRootComponent']

        def world(point):
            return [round(n) for n in transform(root, transform(component, point))]

        zone = {'id': label, 'kind': kind}
        if shape == 'Sphere':
            center = world((0, 0))
            radius = component['SphereRadius']
            # Unreal USphereComponent uses its smallest scaled axis for a sphere.
            scales = [root.get('RelativeScale3D', {}).get(axis, 1)
                      * component.get('RelativeScale3D', {}).get(axis, 1) for axis in 'XYZ']
            zone['circle'] = [*center, round(radius * min(map(abs, scales)))]
        elif shape == 'Box':
            box = component['BoxExtent']
            x, y = box['X'], box['Y']
            zone['polygon'] = [world(p) for p in [(-x,-y), (x,-y), (x,y), (-x,y)]]
        else:
            spline = component['SplineCurves']['Position']['Points']
            zone['polygon'] = [world((p['OutVal']['X'], p['OutVal']['Y'])) for p in spline]
        zones.append(zone)
    if len({z['id'] for z in zones}) != len(zones):
        raise ValueError('Duplicate zone labels')
    destination.write_text(json.dumps(zones, separators=(',',':')) + '\n')
    print(dict(Counter(z['kind'] for z in zones)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('native_zones', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    export(args.native_zones, args.output)
