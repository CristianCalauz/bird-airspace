"""Export common crane tracks from the published Lithuanian GPS study."""

import argparse
import csv
from datetime import datetime, timezone
from hashlib import file_digest
from math import isfinite
from pathlib import Path


SOURCE_SHA256 = "2d0847213cc4bbc7e39a5307d361944029ddd9b1e4adb974f1ceaccf1af37939"
COHORTS = {
    "crane-2016": (("15015", "16096", "16121"), "2016-09-01", "2016-12-01"),
    "crane-spring-2017": (("15015", "16121"), "2017-02-01", "2017-04-01"),
}
HDOP_LIMIT = 5
MIN_SATELLITES = 4


def altitude_reading(row):
    source = row["height-above-msl"]
    try:
        altitude = float(source)
        hdop = float(row["gps:hdop"])
        satellites = int(row["gps:satellite-count"])
    except (TypeError, ValueError):
        return ""
    if isfinite(altitude) and 0 < hdop < HDOP_LIMIT and satellites >= MIN_SATELLITES:
        return source
    return ""


def load_tracks(archive, individuals, start, end):
    tracks = {individual: {} for individual in individuals}
    with archive.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            individual = row["individual-local-identifier"]
            stamp = row["timestamp"]
            if (individual not in tracks or not start <= stamp[:10] < end or row["visible"] != "true"
                    or row["sensor-type"] != "gps" or row["individual-taxon-canonical-name"] != "Grus grus"):
                continue
            if not row["location-long"] or not row["location-lat"]:
                continue
            longitude = float(row["location-long"])
            latitude = float(row["location-lat"])
            if -180 <= longitude <= 180 and -90 <= latitude <= 90:
                instant = datetime.fromisoformat(stamp).replace(tzinfo=timezone.utc)
                tracks[individual].setdefault(instant, (longitude, latitude, altitude_reading(row)))
    return tracks


def sampled_times(track):
    ordered = sorted(track)
    buckets = {}
    for instant in ordered:
        bucket = int(instant.timestamp()) // 1800
        buckets.setdefault(bucket, instant)
    return sorted(set(buckets.values()) | {ordered[-1]})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cohort", choices=COHORTS, default="crane-2016")
    args = parser.parse_args()
    with args.archive.open("rb") as binary:
        if file_digest(binary, "sha256").hexdigest() != SOURCE_SHA256:
            parser.error("unexpected archive checksum; use the GPS source in data/README.md")

    tracks = load_tracks(args.archive, *COHORTS[args.cohort])
    if not all(tracks.values()):
        raise ValueError("The archive must contain GPS fixes for all cranes in the selected cohort")
    with args.output.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["bird_id", "name", "timestamp", "longitude", "latitude", "altitude_m"])
        for individual, track in tracks.items():
            retained = sampled_times(track)
            for instant in retained:
                longitude, latitude, altitude = track[instant]
                stamp = instant.isoformat(timespec="milliseconds").replace("+00:00", "Z")
                writer.writerow([f"crane-{individual}", f"Crane {individual}", stamp, f"{longitude:.6f}", f"{latitude:.6f}", altitude])
            print(f"Crane {individual}: {len(retained)} retained GPS fixes")


if __name__ == "__main__":
    main()
