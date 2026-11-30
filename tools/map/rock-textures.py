"""Decode the captured base-colour mip of each rock material for the offline atlas rasterizer."""
import argparse
import json
from io import BytesIO
from pathlib import Path
import struct

from PIL import Image


def decode(folder):
    for name, texture in json.loads((folder / 'textures.json').read_text()).items():
        width, height = texture['width'], texture['height']
        format_code = {'PF_DXT1': b'DXT1', 'PF_DXT5': b'DXT5'}[texture['format']]
        blocks = (folder / (name + '.blocks')).read_bytes()
        header = struct.pack('<7I', 124, 0x81007, height, width, len(blocks), 0, 1) + bytes(44)
        header += struct.pack('<II4s5I', 32, 4, format_code, 0, 0, 0, 0, 0)
        header += struct.pack('<5I', 0x1000, 0, 0, 0, 0)
        image = Image.open(BytesIO(b'DDS ' + header + blocks)).convert('RGB')
        with (folder / (name + '.rgb')).open('wb') as output:
            output.write(struct.pack('<II', width, height))
            while True:
                output.write(image.tobytes())
                if image.size == (1, 1):
                    break
                image = image.resize(tuple(max(1, n//2) for n in image.size), Image.Resampling.BOX)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('geology', type=Path)
    decode(parser.parse_args().geology)
