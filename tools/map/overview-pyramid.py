"""Build the offline island overview from the fully rendered Gateway scenery."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from shutil import copyfile
from PIL import Image


def package(staging, destination):
    tile_size = 768
    for level in range(5, -1, -1):
        side = 2 ** level
        current = staging / str(level)
        current.mkdir(exist_ok=True, parents=True)
        output = destination / 'atlas' / str(level)
        if level != 1:
            output.mkdir(exist_ok=True, parents=True)

        def write(index):
            x, y = index % side, index // side
            name = f'{x}-{y}.webp'
            if level < 5:
                square = Image.new('RGB', (2*tile_size, 2*tile_size))
                for dy in range(2):
                    for dx in range(2):
                        path = staging / str(level+1) / f'{2*x+dx}-{2*y+dy}.webp'
                        with Image.open(path) as child:
                            square.paste(child, (dx*tile_size, dy*tile_size))
                # The first image can fill a high-DPI desktop before any tiles arrive.
                if level:
                    square = square.resize((tile_size, tile_size), Image.Resampling.LANCZOS)
                square.save(current/name, quality=91, method=4)
            if level != 1:
                copyfile(current/name, output/name)

        with ThreadPoolExecutor(max_workers=6) as threads:
            list(threads.map(write, range(side*side)))
        print('Overview level', level, flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('staging', type=Path)
    cli.add_argument('map_assets', type=Path)
    args = cli.parse_args()
    package(args.staging, args.map_assets)
