# Migration data and credits

## White storks

### Autumn 2018

Fiedler W, Flack A, Schäfle W, Keeves B, Quetting M, Eid B, Schmid H, and Wikelski M (2019). *Data from: Study “LifeTrack White Stork SW Germany” (2013–2019).* Movebank Data Repository. The authors of `moveVis` describe the underlying LifeTrack data as CC0 1.0 and publish the 15-bird sample used here. [Movebank DOI](https://doi.org/10.5441/001/1.ck04mn78) · [moveVis data and licence](https://movevis.org/reference/whitestork_data.html)

The autumn archive includes all 15 birds in the pinned sample from 30 July through 29 September 2018 UTC. The birds share a start region in southwestern Germany and take different routes through Europe and into North Africa. Each bird's last fix marks the limit of its displayed record.

| Track group | Birds | Retained fixes |
| --- | --- | ---: |
| Original four (`first`) | Charlie, Hansi, Linus B, Mirabell | 9,078 |
| Four more storks (`more`) | Angela, Europa, Redrunner, Wendelina | 6,425 |
| Northern Spain (`northern-spain`) | Louis, Muffine, Sara, Sierit | 7,487 |
| Iberia and beyond (`iberia`) | Linus A, Wendelin, Zozu | 5,259 |

Northern Spain groups birds whose southernmost retained fixes are in northeastern Spain. The Iberia and beyond group spans tracks that reach central and southern Spain and, in Wendelin's case, Morocco.

The exporter retains the first recorded position per bird in each 30-minute UTC bucket and each bird's final observation. It rounds coordinates to six decimal places and timestamps to milliseconds. The four groups contain **28,249 fixes** in total. The Java importer validates each CSV, keeps the first valid fix when a bird and timestamp repeat, and sorts each track by time. The map breaks a route where adjacent retained fixes are more than six hours apart. Within a shorter interval the moving marker is an estimated position. The hollow, faded marker shows a last known fix through a gap or after the record ends.

### Spring 2016

Rotics S, Kaatz M, Turjeman S, Zurell D, Wikelski M, Sapir N, Eggers U, Fiedler W, Jeltsch F, and Nathan R (2018). *Data from: Early arrival at breeding grounds: causes, costs and a trade-off with overwintering latitude.* Movebank Data Repository. The GPS data are published under CC0 1.0. [Movebank DOI and licence](https://doi.org/10.5441/001/1.v8d24552)

The Eastern flyway group (`eastern-2016`) contains Gili (`2421/HH847/Gili`), HH596 (`2301/HH596`), and Mina (`2320/HK607/Mina`). Their archived journeys start at different latitudes in Africa and end in Germany. The selected records run from 21 January through 25 April 2016 UTC and contain **8,492 retained fixes**. The exporter keeps the three tags' visible 2016 fixes and applies the same 30-minute sampling and final-fix rules.

### Autumn 2017

Maxhuni Q, Gashi A, Hoxha L, Wolf G, and Fiedler W (2021). *Data from: Study “LifeTrack White Stork Kosova”.* Movebank Data Repository. The GPS source is published under CC0 1.0. [Study DOI](https://doi.org/10.5441/001/1.s367rd3k) · [CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/)

The **Kosovo to Tanzania** group (`kosova-2017`) follows two birds tagged in Kosovo through their southbound migration and first winter observations in Tanzania. The UTC selection runs from 5 July 2017 through 28 February 2018. Each track contains the first visible GPS record in each 30-minute bucket with valid coordinates, plus its final visible fix in the window. The export retains horizontal positions and applies the atlas’s six-hour gap rule.

| Bird | Source individual | Retained fixes |
| --- | --- | ---: |
| Ana | `Ana / DER A1X21 (eobs 3990)` | 8,759 |
| Paqe | `Paqe / DER A1X20 (eobs 3963)` | 8,801 |
| **Total** | | **17,560** |

Download the GPS CSV (66 MB) and run the exporter with Python 3.11 or newer. It verifies the source SHA-256 `b61fc93fc05bbe089080278c4a0e9c52433ce23dbdf3149b2504205ecb4bdc81`. [Source GPS CSV](https://datarepository.movebank.org/server/api/core/bitstreams/ae24a70e-d5b4-482d-90ff-40b849842c25/content)

```sh
python data/prepare_eastern_storks.py "LifeTrack White Stork Kosova-gps.csv" data/storks-2017-kosova.csv --cohort kosova-2017
```

The sampled CSV has SHA-256 `0c8bf5fc14c665ab7f202c459545367b28865c9993e4be76f966a8bc4940b86a`. Paqe’s southernmost retained fix falls on 31 January 2018 at 11:00:06 UTC. Daily wind fields cover the complete archive. [Historical wind](#historical-wind)

## Ospreys

Meyburg B U and Holte D (2022). *Wind effects on the long-distance migration of GPS-tracked adult ospreys (Pandion haliaetus) from Germany.* Dryad. The study’s data are CC0 1.0. [Dataset DOI](https://doi.org/10.5061/dryad.w6m905qt2) · [Dryad reuse terms](https://datadryad.org/publication_policy) · [Associated paper and UTC recording schedule](https://doi.org/10.1111/jav.03016)

### Autumn 2011

The **Germany to West Africa** group (`osprey-2011`) includes every valid hourly GPS fix for four selected tags from 1 August through 31 October 2011 UTC. Each selected tag has fixes in northern Germany and in West Africa during the same autumn window. Positions are sorted, deduplicated by tag and timestamp, and rounded to six decimal places. The same six-hour gap rule applies as for storks.

| Tag | GPS fixes |
| --- | ---: |
| 52029 | 1,566 |
| 68562 | 1,813 |
| 70107 | 1,653 |
| 80937 | 1,299 |
| **Total** | **6,331** |

Download the [pinned Dryad ZIP for version 5](https://datadryad.org/api/v2/versions/346816/download), then run the exporter with Python 3. It checks each selected source file’s SHA-256 before reading the archive.

```sh
python data/prepare_ospreys.py osprey-dryad.zip data/ospreys-2011.csv
```

Track overlap and journey comparisons include the osprey archive. Its daily NOAA fields cover the same dates as the archived tracks. [Historical wind](#historical-wind)

### Autumn 2008

The **Germany to West and Central Africa** group (`osprey-2008`) retains each valid GPS fix from 1 August through 30 November 2008 UTC for five additional ospreys. The same coordinate rounding and timestamp deduplication as autumn 2011 apply. The tracks diverge across Africa. Osprey 74991’s final retained fix is in Chad and Osprey 80938’s is in Senegal. The paper describes Chad as one of the study’s wintering locations. [Study results](https://doi.org/10.1111/jav.03016)

| Tag | Retained fixes |
| --- | ---: |
| 74990 | 1,135 |
| 74991 | 1,053 |
| 80938 | 1,575 |
| 81339 | 1,625 |
| 81340 | 1,517 |
| **Total** | **6,905** |

Use the same pinned Dryad ZIP. The exporter verifies the checksums of the five source files. The resulting CSV has SHA-256 `a22739be37df420dd3b929bbc91f0e92ac34a2fc937c6a0aa84f47c6e829f7fe`.

```sh
python data/prepare_ospreys.py osprey-dryad.zip data/ospreys-2008.csv --cohort osprey-2008
```

Daily NOAA winds cover both routes and all 122 UTC dates in the archive. [Historical wind](#historical-wind)

### Autumn 2009

The **Europe to West and Central Africa** group (`osprey-2009`) retains valid fixes from 1 August through 30 November 2009 UTC. It follows six tags, including three that appear in another autumn group. The exporter applies the same timestamp deduplication and coordinate rounding as the other osprey tracks.

| Tag | Retained fixes | Numeric altitude readings |
| --- | ---: | ---: |
| 74991 | 1,044 | 1,042 |
| 80937 | 1,442 | 1,437 |
| 81339 | 1,542 | 1,535 |
| 94752 | 1,977 | 1,926 |
| 94753 | 1,272 | 1,266 |
| 94757 | 1,931 | 1,845 |
| **Total** | **9,208** | **9,051** |

Use the same checksum-pinned Dryad ZIP. The resulting CSV has SHA-256 `9c904d78f9e95df3988baa15b8b401f62d242ed3331809c453868f1b5902bc86`. The group includes the atlas’s altitude, ground speed and daylight layers. [Dryad dataset and licence](https://datadryad.org/dataset/doi:10.5061/dryad.w6m905qt2)

```sh
python data/prepare_ospreys.py osprey-dryad.zip data/ospreys-2009.csv --cohort osprey-2009
```

Daily NOAA wind fields cover all six tracks and the full 122-day window. [Historical wind](#historical-wind)

## Common cranes

Dagys M and Žydelis R (2024). *Data from: Study “Common Crane Lithuania GPS, 2015-2016”.* Movebank Data Repository. The source is licensed under CC BY 4.0. [Study DOI](https://doi.org/10.5441/001/1.604) · [Licence](https://creativecommons.org/licenses/by/4.0/)

### Autumn 2016

The **Lithuania to western Europe** group (`crane-2016`) covers 1 September through 30 November 2016 UTC. The exporter selects visible GPS observations for three common cranes and reads their horizontal positions. For each bird it keeps the first fix in every 30-minute UTC bucket containing a fix, plus the final fix in the display window. It rounds positions to six decimal places. The final recorded location for each bird defines the end of its displayed track.

| Source individual | Retained fixes | Last displayed country |
| --- | ---: | --- |
| 15015 | 1,378 | Spain |
| 16096 | 1,293 | Germany |
| 16121 | 2,433 | Spain |
| **Total** | **5,104** | |

Download the Movebank GPS CSV (138 MB) and run the exporter with Python 3.11 or newer. It verifies the source SHA-256 `2d0847213cc4bbc7e39a5307d361944029ddd9b1e4adb974f1ceaccf1af37939`. [Source CSV](https://datarepository.movebank.org/server/api/core/bitstreams/1ad86a05-c8bb-428a-b0e8-15ef655d090e/content)

```sh
python data/prepare_cranes.py "Common Crane Lithuania GPS 2015-2016.csv" data/cranes-2016.csv
```

The sampled CSV with GPS altitude has SHA-256 `93bb49d2a884b9752bf915e15e15a4622f48536921b50d95144c017047220812`. All derived tracks carry the source licence and attribution above.

### Spring 2017

The **Spain to Lithuania** group (`crane-spring-2017`) covers 1 February through 31 March 2017 UTC. It follows two of the same tags from their Spanish wintering areas to Lithuania. The exporter applies the same half-hour sampling, coordinate rounding, and altitude screen. The February and March limits define the display window.

| Source individual | Retained fixes |
| --- | ---: |
| 15015 | 1,066 |
| 16121 | 2,808 |
| **Total** | **3,874** |

Use the same checksum-pinned Movebank CSV. The exported spring tracks have SHA-256 `39e9d976942598e46117e87d2156f6c00245dd26cdd136327489cd37073b7065`.

```sh
python data/prepare_cranes.py "Common Crane Lithuania GPS 2015-2016.csv" data/cranes-spring-2017.csv --cohort crane-spring-2017
```

Daily NOAA winds cover both tracks and all 59 UTC dates in the spring window. [Historical wind](#historical-wind)

## GPS altitude

The osprey CSVs retain `Altitude(m)` as `altitude_m`. In autumn 2011, 6,312 of 6,331 fixes have numeric readings from 0 to 2,047 m, including 33 recorded zeros. In autumn 2008, 6,837 of 6,905 fixes have readings from 2 to 2,044 m. In autumn 2009, 9,051 of 9,208 fixes have readings from 2 to 2,044 m. The other fixes retain their horizontal coordinates. The study uses tag altitude with atmospheric pressure levels above sea level, and the data dictionary gives metres without specifying a vertical datum. The atlas displays the reported altitude. Deriving height above terrain would require a separate ground elevation and a compatible vertical reference. [Dryad archive and data dictionary](https://doi.org/10.5061/dryad.w6m905qt2) · [Study methods](https://doi.org/10.1111/jav.03016)

Both crane CSVs use Movebank’s `height-above-msl` field. For the altitude display, a retained fix needs a finite height, a reported horizontal dilution of precision (HDOP) above zero and below five, and at least four reported satellites. The cutoff follows the published crane study’s HDOP screen. HDOP describes horizontal GPS precision, so the retained altitudes remain tag estimates. [Movebank attribute definitions](https://www.movebank.org/cms/movebank-content/movebank-attribute-dictionary) · [Crane study methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC11474074/#s5) · [GPS measurement geometry](https://www.faa.gov/about/office_org/headquarters_offices/ato/service_units/techops/navservices/gnss/gps/howitworks)

In autumn 2016 the screen retains 5,094 readings, from −182 to 2,371 m. They include nine negative readings and one zero. Nine samples used three satellites and one had HDOP 5.1. Those ten fixes keep their original times and horizontal positions with a blank altitude. All 3,874 spring fixes pass the screen. Reported readings range from −736 to 2,444 m, with 14 below zero.

Java returns optional `altitudeM` on the recorded fix, including `lastFix` in a replay frame. On the chart, the cursor follows the Java replay time. Lines connect consecutive readings up to six hours apart and break at any fix with a missing reading. Between recorded positions the readout labels the prior measurement as **Last fix**. The chart jumps to the earliest fix at the highest reported altitude when several readings tie.

In **Compare journeys**, the GPS altitude chart uses the same recorded measurements and gaps. Java returns the measured points and the earliest highest reading for each bird. Elapsed alignment uses the first GPS fix of the track as the origin. Each bird’s card shows its source’s vertical reference. A bird without altitude contributes an empty series.

The **GPS altitude** map layer uses colour boundaries at 500, 1,000 and 1,500 metres. Dots show measured altitude, including zero and negative readings. Lines connect consecutive fixes up to six hours apart when both have altitude, and use the mean of those two readings. A line becomes solid when its final fix is reached by that bird’s replay clock. On the shared map the point outlines match the birds’ route colours, and the legend gives each source’s reference. Fixes with missing altitude still contribute to the horizontal route.

## Ground speed

Java divides the great-circle distance between consecutive retained GPS fixes by the elapsed hours. The layer uses intervals longer than zero and at most six hours, including intervals that cross midnight UTC. Identical coordinates yield zero. The map shows the average across each whole segment. At an exact fix, the readout uses the interval starting at that fix if one is available. A GPS gap or final fix has no following interval.

These are estimates from horizontal displacement and elapsed time. A bird can move along a longer path between fixes, and location error can affect short segments. The four colour bands use cutoffs at 10, 30, and 60 km/h for display.

The **Ground speed** comparison uses the same qualifying intervals as [Daily movement](#daily-movement). Both fixes fall on the same UTC date and are at most six hours apart. Java divides the sum of segment distances by the sum of their durations, so each segment contributes in proportion to its length in time. Dates without a qualifying interval leave a break. The chart places each daily average at its first contributing fix, and the list links to the individual interval starting at that fix.

## Compare journeys

The distance profile adds great-circle distances between adjacent retained fixes up to six hours apart. Longer intervals appear as breaks in the chart. Calendar alignment uses the recorded UTC timestamps. Elapsed alignment starts at day zero for the first displayed observation of each bird.

**Route direction** places arrows along each connected sequence of GPS fixes in timestamp order. The arrows appear on the whole archived route, and the solid and dashed lines still identify sections before and after the replay cursor. The shared map uses each bird’s route colour, with staggered spacing and a small offset to help distinguish overlapping tracks. [MapLibre symbol placement](https://maplibre.org/maplibre-style-spec/layers/#symbol-placement)

Java flags a possible stopover when an uninterrupted sequence of fixes spans at least 24 hours and each fix falls within 10 km of the sequence's initial position. A gap longer than six hours or a fix outside that radius ends the sequence. Candidates include stationary periods at the start or end of a track. Each result shows the date range and number of fixes and opens its initial fix on the map.

Each stopover can display a [historical wind](#historical-wind) sample from its first recorded fix. Java looks up the fix's UTC date, rounds latitude and longitude independently to the nearest 2.5° grid coordinate, and reads the vector if that point exists. **Wind during stay** follows that same grid point from the first through the last UTC date of the stay, including partial first and last days. The chart shows daily mean speed in metres per second and the compass direction the air was moving toward. Samples below 0.25 m/s are shown as calm. Days without a model sample appear as missing.

Choose **Wind speed** in the comparison chart to follow daily model conditions along each journey. Java samples the grid point nearest the first retained fix of each UTC day, so the point can change as the bird moves. The chart breaks across days without a matched sample. Each bird's summary shows the arithmetic mean over its sampled days and lists the individual values.

### Daily movement

Java sums great-circle distances between adjacent fixes that are at most six hours apart and fall on the same UTC day. Each result includes the timestamp of the first contributing fix, the count of qualifying segments, and the sum of their durations. Days without a qualifying segment leave a break, while observed zero-distance segments count toward coverage.

The chart places each point at its first contributing fix. For elapsed alignment, day zero is the first GPS fix of that bird’s journey. Open the sample list to see the recorded distance and hours covered, or jump to that point in the replay.

**Show day on map** highlights just the qualifying segments for the selected bird and UTC date. The map clips the loaded track at UTC midnight and keeps the existing breaks at long GPS gaps. Moving the replay into a new day updates the highlight. A shared journey can restore this layer with `layer=movement`.

### Latitude crossings

The chart uses the four reference latitudes from the osprey study. Java scans the archived fixes for the first pair that reaches each latitude in the selected direction. A pair must be no more than six hours apart. If the second fix lands on the latitude, Java returns that fix. Between fixes, it uses linear interpolation for longitude and time and rounds time to the nearest millisecond for replay. A missing crossing leaves its row open. [Study methods and reference latitudes](https://nsojournals.onlinelibrary.wiley.com/doi/10.1111/jav.03016)

**Between crossings** compares adjacent latitudes when both birds have sampled crossings in chronological order. The elapsed interval includes any time spent stopped and any GPS gaps within the leg. Playback uses the two crossing times as the limits for each Java session.

**Sampled distance** sums the great-circle distances between consecutive fixes up to six hours apart. Java clips the boundary segments at the crossing coordinates. **GPS coverage** divides the duration of those clipped segments by the full elapsed time between crossings. Stationary intervals still count toward coverage when the fixes are close enough in time. The 2008 osprey leg from 24.5° N to 10° N has 90 hours of GPS gaps beyond the six-hour limit and 48.3% coverage.

The map and globe draw latitude guides at those limits. Both timelines start at their respective crossings and use the same elapsed-time scale. Each playhead follows the time confirmed by Java. The hatched intervals come from the same skipped segments used to measure coverage, and the fixes at their endpoints remain available during replay.

Java records cumulative distance at each fix within the leg and at both clipped crossing coordinates. The browser uses the confirmed replay time and interpolates the distance linearly in time within a qualifying segment. The distance stays constant through a longer gap. At the finish, the reading matches the sampled leg total.

The map clips the archived route segments to the crossing coordinates returned by Java. The dashed line shows the sampled route still ahead, and the solid line follows confirmed replay time. A GPS gap splits both lines into separate pieces.

**Crossings by season** includes every track in the selected season. Java analyses each group in the season analysis pool and joins the results with `CompletableFuture`. Concurrent requests for the same season and direction share the reference batch. Choosing another reference latitude uses the same returned profiles. The autumn 2018 sample has eight southbound 38° N crossings across three groups.

A custom latitude applies the same first-crossing rule to one parallel between 90° S and 90° N at up to two decimal places. The season analyses keep the reference profiles cached. Java runs a fresh batch for each custom request. In the Kosovo archive, Ana and Paqe have sampled southbound crossings at the equator and at 2° S.

A finish latitude adds a second parallel in the chosen direction. Each replay leg uses the first sampled crossing at each end, and both birds need a later finish time for **Play both legs**. The season map can show either boundary from the same returned profiles.

### Wind along track

Java selects the first pair of consecutive fixes each UTC day that are at least 10 km apart and at most six hours apart. Both fixes must fall on the same UTC date. The 10 km threshold is an atlas choice to filter short changes in position. Java uses the initial great-circle bearing of the pair and looks up the daily 850 hPa wind at the grid point nearest the first fix. [Great-circle course formula](https://ntrs.nasa.gov/api/citations/20050186557/downloads/20050186557.pdf) · [NOAA wind source](#historical-wind)

For an initial bearing `θ` measured clockwise from north, the along-track component is `eastward × sin(θ) + northward × cos(θ)`. Positive values indicate regional tailwinds and negative values indicate regional headwinds. Days without a qualifying segment or a wind vector leave a gap. Sample counts depend on GPS cadence, movement between fixes, and model coverage. Each value represents one recorded segment and a regional daily mean at a fixed pressure level. Both wind charts use the first GPS fix of each track as day zero when aligned by elapsed time.

## Track overlap

Java groups retained GPS fixes into a grid of 0.5° longitude by 0.5° latitude. Each bird contributes once per cell regardless of how many fixes it has there. The layer covers every track group and the full date range of the selected season. Two birds can contribute to the same cell on different dates. Each cell represents recorded fixes in the sample. Its physical area varies with latitude, and inferred positions between fixes do not contribute.

## Historical wind

The **Wind** overlay uses NCEP/NCAR Reanalysis 1 daily means provided by the NOAA Physical Sciences Laboratory in Boulder, Colorado. It shows the model's eastward and northward wind components at the 850 hPa pressure level. Each subset spans the full UTC date range and migration corridor of its season. [NOAA reanalysis documentation](https://www.psl.noaa.gov/data/gridded/data.ncep.reanalysis.html)

| Season | UTC dates | Latitude | Longitude | Vectors |
| --- | --- | --- | --- | ---: |
| Autumn 2018 | 30 July–29 September | 27.5°N–52.5°N | 15°W–15°E | 8,866 |
| Spring 2016 | 21 January–25 April | 32.5°S–55°N | 7.5°E–40°E | 48,384 |
| Kosovo to Tanzania, autumn 2017 | 5 July 2017–28 February 2018 | 10°S–47.5°N | 17.5°E–47.5°E | 74,568 |
| Common cranes, autumn 2016 | 1 September–30 November | 35°N–60°N | 12.5°W–32.5°E | 19,019 |
| Common cranes, spring 2017 | 1 February–31 March | 35°N–60°N | 12.5°W–32.5°E | 12,331 |
| Ospreys, autumn 2011 | 1 August–31 October | 2.5°N–57.5°N | 22.5°W–20°E | 38,088 |
| Ospreys, autumn 2008 | 1 August–30 November | 2.5°N–57.5°N | 22.5°W–20°E | 50,508 |
| Ospreys, autumn 2009 | 1 August–30 November | 2.5°N–57.5°N | 22.5°W–20°E | 50,508 |

The 2.5° grid spacing corresponds to roughly 280 km north to south and 140–280 km east to west across these latitudes. The arrows point in the direction the air is moving and use colour for speed in metres per second. Arrows appear at speeds of at least 0.25 m/s. The overview draws a 5° subset of the same points. Zoom level 3 and above draws the full available grid. Each field averages a full UTC day at a pressure level whose altitude varies with atmospheric conditions. It provides regional context alongside the individual GPS fixes.

In paired replay, each separate map uses the UTC date of its own replay clock. The shared map shows one field and follows the selected bird’s date. Each legend identifies the UTC day and pressure level of the arrows.

The readings below the legend round each usable replay longitude and latitude to the nearest 2.5° grid point, using the same rule as Java’s wind charts. By default, they use the field already served for that map’s date. With **Use each bird’s UTC date for readings** enabled on the shared map, Java samples each bird at the timestamp in its replay frame. The ring marks the model coordinates, and the label identifies whether placement used a GPS fix or an estimated position. GPS gaps, tracks outside their time range, and locations outside the bundled field have no reading.

Regenerate the 302,272 bundled vectors with Python 3.12. The script downloads the daily zonal (`uwnd`) and meridional (`vwnd`) subsets from NOAA, checks the dates and grid axes, and writes both components to three decimal places. For a range spanning two calendar years, it requests each year’s slice and writes the fields in UTC date order.

```sh
python data/prepare_wind.py data/wind-2018.csv
python data/prepare_wind.py data/wind-2016.csv --season spring-2016
python data/prepare_wind.py data/wind-2017-kosova.csv --season kosova-autumn-2017
python data/prepare_wind.py data/wind-2016-cranes.csv --season crane-autumn-2016
python data/prepare_wind.py data/wind-2017-cranes.csv --season crane-spring-2017
python data/prepare_wind.py data/wind-2011-ospreys.csv --season osprey-autumn-2011
python data/prepare_wind.py data/wind-2008-ospreys.csv --season osprey-autumn-2008
python data/prepare_wind.py data/wind-2009-ospreys.csv --season osprey-autumn-2009
```

| File | SHA-256 |
| --- | --- |
| `wind-2018.csv` | `583e66825260e7c146c4cd09216a747048d94e70507cff7158483438a0fa8a0c` |
| `wind-2016.csv` | `e2067b65cdeff4803cf299a8b457f0ae9d2419e07fa46ffd10455800a838c4ff` |
| `wind-2017-kosova.csv` | `7acc5184a0524157593a4a403f8fe071e1369a3faedb5f7403adb884a8b30fd8` |
| `wind-2016-cranes.csv` | `d84f212c0697b4398079670e1a68fb96e5e240af2e4abb33e127b0fdb7bd44f8` |
| `wind-2017-cranes.csv` | `a6d47fd71e69f8a49df186839b24910992b595f29cddb2c782e576c88bac0b62` |
| `wind-2011-ospreys.csv` | `ac613c69971cc75219bc558c5e5fadebbfe231668c08a216704bf5b3e8dc63ab` |
| `wind-2008-ospreys.csv` | `b6e14944dff4e06b58868ffe59e45c054d847cc43debac525c2e0eff57645a32` |
| `wind-2009-ospreys.csv` | `59c4c24e25f16cc576e9a166f7cc4ac69adb8236299674b8988270d5f48a8fd0` |

## Regenerate the archive

Download the [pinned `whitestork_data.rda` file](https://raw.githubusercontent.com/16EAGLE/moveVis/cf88cdcc0a44bd48c7f0bd35bc3f40f6d3f94283/data/whitestork_data.rda). The converter checks its SHA-256 before reading it. With `uv` and Python 3.12 or later, run from the repository root.

```sh
uv run --python 3.12 data/prepare_storks.py /path/to/whitestork_data.rda data/storks-2018.csv
uv run --python 3.12 data/prepare_storks.py /path/to/whitestork_data.rda data/storks-2018-more.csv --cohort more
uv run --python 3.12 data/prepare_storks.py /path/to/whitestork_data.rda data/storks-2018-northern-spain.csv --cohort northern-spain
uv run --python 3.12 data/prepare_storks.py /path/to/whitestork_data.rda data/storks-2018-iberia.csv --cohort iberia
```

Python is used for these one-time data exports. The Java application imports all five GPS CSVs concurrently on startup.

| File | SHA-256 |
| --- | --- |
| `storks-2018.csv` | `349e323cb2350d677b5c67c8be2118458c698ceb3049efb6d73b8ceb4aa68947` |
| `storks-2018-more.csv` | `107d8e0b0c2a49ca662780e321e4bd7aa499089d32d9a33b5a32768a6757c436` |
| `storks-2018-northern-spain.csv` | `726fb983c7e86a198b99bbf8be903c5ec0f1205e01d975c6698d5303e5bc624c` |
| `storks-2018-iberia.csv` | `485d3159135bccb7dc22ab9f0f2d454d9c313f3df1dfbcbebed147f122f86c27` |

For spring 2016, download the [source GPS CSV](https://datarepository.movebank.org/server/api/core/bitstreams/ed3529e6-ce20-4237-8875-9d35fdbf9a0f/content) (273 MB). The converter checks its SHA-256. The output `storks-2016-east.csv` has SHA-256 `75806efbf2510fe1835f7ae79e3e3cbe19f57166e409b3ad6d83265d8f9c6ca8`.

```sh
python data/prepare_eastern_storks.py /path/to/eastern-flyway-gps.csv data/storks-2016-east.csv
```

## Map and photograph

- The display map is derived from Natural Earth 1:50m administrative boundaries, version 5.1.2, in the public domain. The script retains polygons around the migration region and rounds coordinates to keep the local asset small. [Source GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) · [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)
- The globe and eastern flyway map use the coarser Natural Earth 1:110m country polygons from the same release. The generated asset retains worldwide coverage. [World source GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson)
- Shaded relief uses Natural Earth’s public-domain grayscale rasters derived from downsampled SRTM Plus data. The 1:50m raster supplies the overview. The medium-size 1:10m raster supplies the detail tiles. Both archives contain a `VERSION.txt` file marked `2.0.0`. The tiles use an earth-toned palette and leave the flat water tint transparent. [1:50m shaded relief](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/) · [1:10m shaded relief](https://www.naturalearthdata.com/downloads/10m-shaded-relief/10m-shaded-relief-basic/)
- Charles J. Sharp photographed the white stork in flight with a transmitter. The app uses the resized Commons image and crops its presentation in the species card. [Photograph](https://commons.wikimedia.org/wiki/File:White_stork_(Ciconia_ciconia)_in_flight_with_transmitter.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- NASA/Ken Thornsley photographed the osprey in flight carrying a fish. The app uses the 960-pixel Commons preview, cropped in the species card. [Photograph and public-domain credit](https://commons.wikimedia.org/wiki/File:Osprey_in_low-altitude_flight.jpg)
- Phadke09 photographed the common crane in flight. The app uses the 960-pixel Commons preview, cropped in the species card. [Photograph](https://commons.wikimedia.org/wiki/File:Common_Crane_in_flight.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Regenerate the basemaps with the corresponding source files.

```sh
node data/prepare-map.mjs ne_50m_admin_0_countries.geojson frontend/public/corridor.geojson
node data/prepare-map.mjs ne_110m_admin_0_countries.geojson frontend/public/world.geojson --world
```

Extract `SR_50M.tif` from the overview ZIP with SHA-256 `ff810f5f2747463fd8ffa612b23e5f5e5d593a345218976872b6749610976ab7`. Extract `SR_LR.tif` from the detail ZIP with SHA-256 `e3aa47b13aff26e1b4b3792a94100d8667d3147046aeac7840be00a15f839d18`. Use Python 3 and Pillow 12.2.0 to generate the transparent Web Mercator tiles. [Overview ZIP](https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip) · [Detail ZIP](https://naturalearth.s3.amazonaws.com/10m_raster/SR_LR.zip)

```sh
python data/prepare-relief.py SR_50M.tif frontend/public/relief
python data/prepare-relief.py SR_LR.tif frontend/public/relief --detail
```

The script writes 512-pixel XYZ WebP tiles at zooms 0–2 for the overview and zoom 3 for detail. Zoom 3 adds 64 tiles totaling 2.57 MiB. MapLibre requests the tiles visible in the viewport and enlarges the finest tiles at higher zooms. The map and globe use the same bundled files.
