"""Build local XYZ WebP tiles from Natural Earth grayscale relief."""

from argparse import ArgumentParser
from math import atan, degrees, pi, sinh
from pathlib import Path

from PIL import Image


TILE_SIZE = 512
STRIP_HEIGHT = 8
OCEAN_GRAY = 206
Image.MAX_IMAGE_PIXELS = 16200 * 8100


def mercator_row(row, size, height):
    latitude = degrees(atan(sinh(pi * (1 - 2 * row / size))))
    return (90 - latitude) / 180 * height


def project_relief(source, size):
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


def build_tiles(source, output, detail):
    dimensions = (16200, 8100) if detail else (10800, 5400)
    min_zoom, max_zoom = (3, 3) if detail else (0, 2)
    with Image.open(source) as raster:
        if raster.size != dimensions or raster.mode != 'L':
            raise ValueError(f'Expected a {dimensions[0]} × {dimensions[1]} grayscale raster')
        projected = project_relief(raster, TILE_SIZE << max_zoom)

    for zoom in range(min_zoom, max_zoom + 1):
        tiles = 1 << zoom
        size = tiles * TILE_SIZE
        shading = projected.resize((size, size), Image.Resampling.LANCZOS)
        for x in range(tiles):
            directory = output / str(zoom) / str(x)
            directory.mkdir(parents=True, exist_ok=True)
            for y in range(tiles):
                bounds = (x * TILE_SIZE, y * TILE_SIZE, (x + 1) * TILE_SIZE, (y + 1) * TILE_SIZE)
                colour_relief(shading.crop(bounds)).save(directory / f'{y}.webp', lossless=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='SR_50M.tif, or SR_LR.tif with --detail')
    parser.add_argument('output', type=Path)
    parser.add_argument('--detail', action='store_true', help='write zoom 3 from the 1:10m raster')
    args = parser.parse_args()
    build_tiles(args.source, args.output, args.detail)
