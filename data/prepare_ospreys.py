"""Export the selected autumn 2011 osprey tracks from Dryad version 346816."""

import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile


SOURCE_FILES = {
    "52029": "e9d8f38f783e2c3113b0773a3fe8916f83200655421cd6903078aefffc8482e0",
    "68562": "6e3bb6e1a2039be30610ca998bae3ff435785d26e096ab714a733274c179d92a",
    "70107": "1fb7bbbb38402f4aab37b19972a4e85c70b526b5ff236fd3f146f6d45bdab9b4",
    "80937": "63a844f5e363cc56f7d404ca575fe4a9a6e6abeb1454e808d60e614209cc712d",
}
START = datetime(2011, 8, 1, tzinfo=timezone.utc)
END = datetime(2011, 11, 1, tzinfo=timezone.utc)


def track(archive, tag, expected_hash):
    source = archive.read(f"{tag}.txt")
    if sha256(source).hexdigest() != expected_hash:
        raise ValueError(f"Unexpected source checksum for tag {tag}")

    fixes = {}
    rows = csv.DictReader(source.decode("utf-8-sig").splitlines(), delimiter="\t")
    for row in rows:
        if row["Year"] != "2011":
            continue
        instant = datetime.strptime(f"{row['Date']} {row['Time']}", "%d.%m.%Y %H:%M").replace(tzinfo=timezone.utc)
        if not START <= instant < END:
            continue
        longitude = float(row["Longitude(E)"].replace(",", "."))
        latitude = float(row["Latitude(N)"].replace(",", "."))
        if -180 <= longitude <= 180 and -90 <= latitude <= 90:
            altitude = row["Altitude(m)"].strip()
            fixes.setdefault(instant, (longitude, latitude, None if altitude in ("", "NA") else int(altitude)))

    if not fixes:
        raise ValueError(f"No valid fixes for tag {tag} in the display window")
    return sorted(fixes.items())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    with ZipFile(args.archive) as archive:
        tracks = {tag: track(archive, tag, digest) for tag, digest in SOURCE_FILES.items()}
    with args.output.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["bird_id", "name", "timestamp", "longitude", "latitude", "altitude_m"])
        for tag, fixes in tracks.items():
            for instant, (longitude, latitude, altitude) in fixes:
                stamp = instant.isoformat(timespec="milliseconds").replace("+00:00", "Z")
                writer.writerow([f"osprey-{tag}", f"Osprey {tag}", stamp, f"{longitude:.6f}", f"{latitude:.6f}", altitude])
            print(f"Osprey {tag}: {len(fixes)} GPS fixes")


if __name__ == "__main__":
    main()
