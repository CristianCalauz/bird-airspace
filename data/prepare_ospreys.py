"""Export selected autumn osprey tracks from Dryad version 346816."""

import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile


SOURCE_2011 = {
    "52029": "e9d8f38f783e2c3113b0773a3fe8916f83200655421cd6903078aefffc8482e0",
    "68562": "6e3bb6e1a2039be30610ca998bae3ff435785d26e096ab714a733274c179d92a",
    "70107": "1fb7bbbb38402f4aab37b19972a4e85c70b526b5ff236fd3f146f6d45bdab9b4",
    "80937": "63a844f5e363cc56f7d404ca575fe4a9a6e6abeb1454e808d60e614209cc712d",
}
SOURCE_2008 = {
    "74990": "a39df3e2fb83242ef469d94e03cbec069befd6339829b197ad86e722e285d4a1",
    "74991": "0edd2ab63b0e5c9ceed0e18eaf062b1655fce2536df482f3848c4eec92a0cbc2",
    "80938": "cd0f8618647e1474f25df30a6ce2750b921e332fc13a5028a1dd30709911945e",
    "81339": "43b1142adf1e8bbb20b1c207a38404da0db8971471145b1e39afdb1cd846956b",
    "81340": "65d9b70896726d679199d88a70f1234a9214f3dfa3b73a625d7fc3687d6f68d8",
}
SOURCE_2009 = {
    "74991": SOURCE_2008["74991"],
    "80937": SOURCE_2011["80937"],
    "81339": SOURCE_2008["81339"],
    "94752": "8318e4ab000b6bfb61e9f98abaa000ff88c7852b25183cc00f365fadfdc8c68b",
    "94753": "76ea4c239dd3c5a0ab441900c56f6ec973292b264bd16df5d007d763e853e863",
    "94757": "d6abaa811d39ca709b3600ac0386d49f5da8dd5d5a3810ca2c715eda340e2e2a",
}
COHORTS = {
    "osprey-2011": (datetime(2011, 8, 1, tzinfo=timezone.utc), datetime(2011, 11, 1, tzinfo=timezone.utc), SOURCE_2011),
    "osprey-2008": (datetime(2008, 8, 1, tzinfo=timezone.utc), datetime(2008, 12, 1, tzinfo=timezone.utc), SOURCE_2008),
    "osprey-2009": (datetime(2009, 8, 1, tzinfo=timezone.utc), datetime(2009, 12, 1, tzinfo=timezone.utc), SOURCE_2009),
}


def track(archive, tag, expected_hash, start, end):
    source = archive.read(f"{tag}.txt")
    if sha256(source).hexdigest() != expected_hash:
        raise ValueError(f"Unexpected source checksum for tag {tag}")

    fixes = {}
    rows = csv.DictReader(source.decode("utf-8-sig").splitlines(), delimiter="\t")
    year = str(start.year)
    for row in rows:
        if row["Year"] != year:
            continue
        instant = datetime.strptime(f"{row['Date']} {row['Time']}", "%d.%m.%Y %H:%M").replace(tzinfo=timezone.utc)
        if not start <= instant < end:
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
    parser.add_argument("--cohort", choices=COHORTS, default="osprey-2011")
    args = parser.parse_args()

    start, end, sources = COHORTS[args.cohort]
    with ZipFile(args.archive) as archive:
        tracks = {tag: track(archive, tag, digest, start, end) for tag, digest in sources.items()}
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
