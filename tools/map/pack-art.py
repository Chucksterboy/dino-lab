"""Prepare original botanical and ground artwork for the map renderer."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps


def main(botany, ground, dest):
    dest.mkdir(parents=True, exist_ok=True)
    with Image.open(botany) as sheet:
        if sheet.mode != 'RGBA' or sheet.width != sheet.height:
            raise ValueError('The botanical source must be a square RGBA sprite sheet.')
        sheet.resize((1152, 1152), Image.Resampling.LANCZOS).save(dest/'botany.webp', quality=90, method=6)
    with Image.open(ground) as sheet:
        unit = sheet.width // 2
        for i in range(4):
            x, y = i % 2 * unit, i // 2 * unit
            crop = sheet.crop((x+2, y+2, x+unit-2, y+unit-2)).convert('L').resize((384,384), Image.Resampling.LANCZOS)
            luminance = np.asarray(crop).astype('f')
            # Soft-light uses middle grey as neutral so the native atlas retains its colour.
            luminance = np.clip(128 + (luminance - luminance.mean()) * 48 / max(1, luminance.std()), 0, 255)
            crop = Image.fromarray(luminance.astype('uint8'))
            pair = Image.new('L', (768, 384))
            pair.paste(crop); pair.paste(ImageOps.mirror(crop), (384,0))
            texture = Image.new('L', (768,768))
            texture.paste(pair); texture.paste(ImageOps.flip(pair), (0,384))
            texture.save(dest/f'ground-{i}.webp', quality=82, method=4)


if __name__ == '__main__':
    cli=argparse.ArgumentParser()
    for arg in ('botany','ground','dest'):
        cli.add_argument(arg,type=Path)
    args=cli.parse_args()
    main(args.botany,args.ground,args.dest)
