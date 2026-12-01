"""Export the atlas's eastern flyway cohorts from pinned Movebank GPS files."""

import argparse
import csv
from datetime import datetime, timezone
from hashlib import file_digest
from pathlib import Path
from typing import NamedTuple


class Selection(NamedTuple):
    sha256: str
    start: str
    until: str
    birds: dict[str, tuple[str, str]]


SELECTIONS = {
    "eastern-2016": Selection(
        "07df7d22d558f87a7a12bf49d1cf23d13c91596ff028d77c488c79aca667baec",
        "2016-01-01",
        "2017-01-01",
        {
            "2421/HH847/Gili": ("gili", "Gili"),
            "2301/HH596": ("hh596", "HH596"),
            "2320/HK607/Mina": ("mina", "Mina"),
        },
    ),
    "kosova-2017": Selection(
        "b61fc93fc05bbe089080278c4a0e9c52433ce23dbdf3149b2504205ecb4bdc81",
        "2017-07-05",
        "2018-03-01",
        {
            "Ana / DER A1X21 (eobs 3990)": ("ana", "Ana"),
            "Paqe / DER A1X20 (eobs 3963)": ("paqe", "Paqe"),
        },
    ),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cohort", choices=SELECTIONS, default="eastern-2016")
    args = parser.parse_args()
    selection = SELECTIONS[args.cohort]
    with args.archive.open("rb") as binary:
        if file_digest(binary, "sha256").hexdigest() != selection.sha256:
            parser.error("unexpected archive checksum; use the GPS source in data/README.md")

    tracks = {bird: {} for bird, _ in selection.birds.values()}
    with args.archive.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            identity = selection.birds.get(row["individual-local-identifier"])
            timestamp = row["timestamp"]
            if not identity or not selection.start <= timestamp < selection.until or row["visible"] != "true":
                continue
            if not row["location-long"] or not row["location-lat"]:
                continue
            bird, _ = identity
            instant = datetime.fromisoformat(timestamp).replace(tzinfo=timezone.utc)
            longitude = float(row["location-long"])
            latitude = float(row["location-lat"])
            if -180 <= longitude <= 180 and -90 <= latitude <= 90:
                tracks[bird].setdefault(instant, (longitude, latitude))

    with args.output.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["bird_id", "name", "timestamp", "longitude", "latitude"])
        for bird, name in sorted(selection.birds.values()):
            track = tracks[bird]
            if not track:
                raise ValueError(f"The source contains no eligible fixes for {name}")
            buckets = {}
            ordered = sorted(track)
            for instant in ordered:
                bucket = int(instant.timestamp()) // 1800
                buckets.setdefault(bucket, instant)
            retained = sorted(set(buckets.values()) | {ordered[-1]})
            for instant in retained:
                longitude, latitude = track[instant]
                stamp = instant.isoformat(timespec="milliseconds").replace("+00:00", "Z")
                writer.writerow([bird, name, stamp, f"{longitude:.6f}", f"{latitude:.6f}"])
            print(f"{name}: {len(retained)} retained fixes, {retained[0].date()} to {retained[-1].date()}")


if __name__ == "__main__":
    main()
