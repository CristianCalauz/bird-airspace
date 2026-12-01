"""Bundle daily NOAA NCEP/NCAR Reanalysis 1 vectors for an atlas season."""

import argparse
import csv
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import groupby
from math import isfinite
from pathlib import Path
import re
from urllib.request import urlopen


SOURCE = "https://psl.noaa.gov/thredds/dodsC/Datasets/ncep.reanalysis/Dailies/pressure"
ROW = re.compile(r"\[(\d+)\]\[0\]\[(\d+)\]")


@dataclass(frozen=True)
class Subset:
    start: date
    end: date
    latitude_indices: tuple[int, int]
    longitude_ranges: tuple[tuple[int, int], ...]


SUBSETS = {
    "autumn-2018": Subset(date(2018, 7, 30), date(2018, 9, 29), (15, 25), ((138, 143), (0, 6))),
    "spring-2016": Subset(date(2016, 1, 21), date(2016, 4, 25), (14, 49), ((3, 16),)),
    "kosova-autumn-2017": Subset(date(2017, 7, 5), date(2018, 2, 28), (17, 40), ((7, 19),)),
    "crane-autumn-2016": Subset(date(2016, 9, 1), date(2016, 11, 30), (12, 22), ((139, 143), (0, 13))),
    "crane-spring-2017": Subset(date(2017, 2, 1), date(2017, 3, 31), (12, 22), ((139, 143), (0, 13))),
    "osprey-autumn-2011": Subset(date(2011, 8, 1), date(2011, 10, 31), (13, 35), ((135, 143), (0, 8))),
    "osprey-autumn-2008": Subset(date(2008, 8, 1), date(2008, 11, 30), (13, 35), ((135, 143), (0, 8))),
    "osprey-autumn-2009": Subset(date(2009, 8, 1), date(2009, 11, 30), (13, 35), ((135, 143), (0, 8))),
}


def read_component(component, subset, dates, first_column, last_column):
    year = dates[0].year
    year_start = date(year, 1, 1)
    first_day = (dates[0] - year_start).days
    last_day = (dates[-1] - year_start).days
    first_row, last_row = subset.latitude_indices
    latitudes = [90 - 2.5 * i for i in range(first_row, last_row + 1)]
    query = f"{component}[{first_day}:1:{last_day}][2][{first_row}:1:{last_row}][{first_column}:1:{last_column}]"
    url = f"{SOURCE}/{component}.{year}.nc.ascii?{query}"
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
        "time": [(day - reference).days * 24 for day in dates],
        "level": [850],
        "lat": latitudes,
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
            key = (dates[day_index], longitude if longitude < 180 else longitude - 360, latitudes[latitude_index])
            if key in vectors or not isfinite(speed) or abs(speed) >= 200:
                raise ValueError(f"Missing or duplicate wind component at {key}")
            vectors[key] = speed
    if len(vectors) != len(dates) * len(latitudes) * len(longitudes):
        raise ValueError(f"Incomplete NOAA grid from {url}")
    return vectors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--season", choices=SUBSETS, default="autumn-2018")
    args = parser.parse_args()
    subset = SUBSETS[args.season]
    dates = [subset.start + timedelta(days=i) for i in range((subset.end - subset.start).days + 1)]

    eastward = {}
    northward = {}
    for _, same_year in groupby(dates, key=lambda day: day.year):
        year_dates = list(same_year)
        for first_column, last_column in subset.longitude_ranges:
            eastward.update(read_component("uwnd", subset, year_dates, first_column, last_column))
            northward.update(read_component("vwnd", subset, year_dates, first_column, last_column))
    if eastward.keys() != northward.keys():
        raise ValueError("NOAA wind components have different grids")

    with args.output.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["day", "longitude", "latitude", "eastward_ms", "northward_ms"])
        for key in sorted(eastward):
            writer.writerow([*key, f"{eastward[key]:.3f}", f"{northward[key]:.3f}"])
    print(f"Wrote {len(eastward)} vectors across {len(dates)} UTC days.")


if __name__ == "__main__":
    main()
