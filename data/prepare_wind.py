"""Bundle daily NOAA NCEP/NCAR Reanalysis 1 vectors for the 2018 atlas."""

import argparse
import csv
from datetime import date, timedelta
from math import isfinite
from pathlib import Path
import re
from urllib.request import urlopen


SOURCE = "https://psl.noaa.gov/thredds/dodsC/Datasets/ncep.reanalysis/Dailies/pressure"
START = date(2018, 7, 30)
END = date(2018, 9, 29)
DATES = [START + timedelta(days=i) for i in range((END - START).days + 1)]
LATITUDES = [52.5 - 2.5 * i for i in range(11)]
FIRST_DAY = (START - date(2018, 1, 1)).days
LAST_DAY = (END - date(2018, 1, 1)).days
ROW = re.compile(r"\[(\d+)\]\[0\]\[(\d+)\]")


def read_component(component, first_column, last_column):
    query = f"{component}[{FIRST_DAY}:1:{LAST_DAY}][2][15:1:25][{first_column}:1:{last_column}]"
    url = f"{SOURCE}/{component}.2018.nc.ascii?{query}"
    with urlopen(url, timeout=45) as response:
        report = response.read().decode("ascii")

    sections = report.split("---------------------------------------------\n", 1)[1].strip().split("\n\n")
    data, *axis_sections = sections
    axes = {}
    for section in axis_sections:
        name, values = section.split("\n", 1)
        axis = name.split(".", 1)[1].split("[", 1)[0]
        axes[axis] = [float(value) for value in values.split(",")]
    longitudes = [i * 2.5 for i in range(first_column, last_column + 1)]
    reference = date(1800, 1, 1)
    if axes != {
        "time": [(day - reference).days * 24 for day in DATES],
        "level": [850],
        "lat": LATITUDES,
        "lon": longitudes,
    }:
        raise ValueError(f"NOAA response axes differ from the requested grid at {url}")

    vectors = {}
    for line in data.splitlines()[1:]:
        indices, *values = line.split(",")
        match = ROW.fullmatch(indices)
        if not match or len(values) != len(longitudes):
            raise ValueError(f"Unexpected NOAA vector row at {url}: {indices}")
        day_index, latitude_index = map(int, match.groups())
        for longitude, value in zip(longitudes, values, strict=True):
            speed = float(value)
            key = (DATES[day_index], longitude if longitude < 180 else longitude - 360, LATITUDES[latitude_index])
            if key in vectors or not isfinite(speed) or abs(speed) >= 200:
                raise ValueError(f"Missing or duplicate wind component at {key}")
            vectors[key] = speed
    if len(vectors) != len(DATES) * len(LATITUDES) * len(longitudes):
        raise ValueError(f"Incomplete NOAA grid from {url}")
    return vectors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    eastward = read_component("uwnd", 138, 143) | read_component("uwnd", 0, 6)
    northward = read_component("vwnd", 138, 143) | read_component("vwnd", 0, 6)
    if eastward.keys() != northward.keys():
        raise ValueError("NOAA wind components have different grids")

    with args.output.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["day", "longitude", "latitude", "eastward_ms", "northward_ms"])
        for key in sorted(eastward):
            writer.writerow([*key, f"{eastward[key]:.3f}", f"{northward[key]:.3f}"])
    print(f"Wrote {len(eastward)} vectors across {len(DATES)} UTC days.")


if __name__ == "__main__":
    main()
