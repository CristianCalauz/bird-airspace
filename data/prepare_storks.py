# /// script
# requires-python = ">=3.12"
# dependencies = ["rdata==1.0.0"]
# ///

"""Export a reproducible Bird Airspace CSV from the pinned moveVis archive."""

import argparse
from hashlib import sha256
from pathlib import Path
import warnings

import pandas as pd
import rdata


ARCHIVE_SHA256 = "930afdea6d079f6a3305e49bb84c15f10a7215ccadebdab718b1f7c6449b5cca"
COHORTS = {
    "first": {"Charlie": "charlie", "Hansi": "hansi", "Linus B": "linus-b", "Mirabell": "mirabell"},
    "more": {"Angela": "angela", "Europa": "europa", "Redrunner": "redrunner", "Wendelina": "wendelina"},
    "northern-spain": {"Louis": "louis", "Muffine": "muffine", "Sara": "sara", "Sierit": "sierit"},
    "iberia": {"Linus A": "linus-a", "Wendelin": "wendelin", "Zozu": "zozu"},
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cohort", default="first", choices=COHORTS)
    args = parser.parse_args()
    birds = COHORTS[args.cohort]

    if sha256(args.archive.read_bytes()).hexdigest() != ARCHIVE_SHA256:
        parser.error("unexpected archive checksum; use the pinned file in data/README.md")

    with warnings.catch_warnings():
        # The companion R spatial object is unused. Its class metadata needs no conversion.
        warnings.filterwarnings("ignore", message="Missing constructor for R class.*", module="rdata.*")
        source = rdata.read_rda(args.archive)["df"]

    observations = source.loc[source["name"].isin(birds)].rename(columns={
        "location-long": "longitude", "location-lat": "latitude",
    })
    observations["bird_id"] = observations["name"].map(birds)
    observations["timestamp"] = pd.to_datetime(observations["timestamp"], unit="s", utc=True).dt.round("ms")
    observations = observations.loc[observations["timestamp"].between(
        pd.Timestamp("2018-07-30", tz="UTC"), pd.Timestamp("2018-09-30", tz="UTC"), inclusive="left",
    )].sort_values(["bird_id", "timestamp"], kind="stable")

    buckets = observations.assign(bucket=observations["timestamp"].dt.floor("30min"))
    first_in_bucket = buckets.drop_duplicates(["bird_id", "bucket"])
    last_per_bird = observations.groupby("bird_id").tail(1)
    result = pd.concat([first_in_bucket, last_per_bird]).drop_duplicates(["bird_id", "timestamp"])
    result = result.sort_values(["bird_id", "timestamp"], kind="stable")
    result["timestamp"] = result["timestamp"].dt.strftime("%Y-%m-%dT%H:%M:%S.%f").str[:-3] + "Z"
    result.to_csv(args.output, index=False, columns=["bird_id", "name", "timestamp", "longitude", "latitude"],
                  lineterminator="\n", float_format="%.6f")
    print(result.groupby("name")["timestamp"].agg(["size", "min", "max"]).to_string())


if __name__ == "__main__":
    main()
