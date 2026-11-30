"""Build local XYZ WebP tiles from the Natural Earth SR_50M.tif raster."""

from argparse import ArgumentParser
from math import atan, degrees, pi, sinh
from pathlib import Path

from PIL import Image


TILE_SIZE = 512
MAX_ZOOM = 2
STRIP_HEIGHT = 8
OCEAN_GRAY = 206


def mercator_row(row, size, height):
    latitude = degrees(atan(sinh(pi * (1 - 2 * row / size))))
    return (90 - latitude) / 180 * height


def project_relief(source):
    size = TILE_SIZE << MAX_ZOOM
    _, height = source.size
    raster = source.resize((size, height), Image.Resampling.LANCZOS)
    strips = []
    for row in range(0, size, STRIP_HEIGHT):
        bottom = row + STRIP_HEIGHT
        north = mercator_row(row, size, height)
        south = mercator_row(bottom, size, height)
        strips.append(((0, row, size, bottom), (0, north, 0, south, size, south, size, north)))
    return raster.transform((size, size), Image.Transform.MESH, strips, Image.Resampling.BILINEAR)


def colour_relief(shading):
    palette = []
    for gray in range(256):
        delta = gray - OCEAN_GRAY
        strength = max(0, abs(delta) - 2)
        if delta < 0:
            palette.extend((11, 25, 29, min(171, round(strength * 2.4))))
        else:
            palette.extend((181, 172, 131, min(117, round(strength * 2.6))))
    overlay = shading.convert('P')
    overlay.putpalette(palette, rawmode='RGBA')
    return overlay.convert('RGBA')


def build_tiles(source, output):
    with Image.open(source) as raster:
        if raster.size != (10800, 5400) or raster.mode != 'L':
            raise ValueError('Expected the 10,800 × 5,400 grayscale Natural Earth SR_50M raster')
        projected = project_relief(raster)

    for zoom in range(MAX_ZOOM + 1):
        tiles = 1 << zoom
        size = tiles * TILE_SIZE
        overlay = colour_relief(projected.resize((size, size), Image.Resampling.LANCZOS))
        for x in range(tiles):
            directory = output / str(zoom) / str(x)
            directory.mkdir(parents=True, exist_ok=True)
            for y in range(tiles):
                bounds = (x * TILE_SIZE, y * TILE_SIZE, (x + 1) * TILE_SIZE, (y + 1) * TILE_SIZE)
                overlay.crop(bounds).save(directory / f'{y}.webp', lossless=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build_tiles(args.source, args.output)
