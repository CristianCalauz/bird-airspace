# Bird Airspace development log

Add the newest dated entry at the top. Record the change or question, what we tried, what the evidence showed, and the next step. Link the relevant commit, demo, screenshot, or benchmark so a future reader can trace the outcome.

## 2026-12-02 — Package and verify the v2.81 release

- **Package.** Bundled the tested Java 25 jar, standalone scheduling report and SHA-256 checksums from build `82971cb`. The Linux amd64 Jib archive contains the same browser build and all 19 GPS and wind CSVs.
- **Local release check.** Ran the Jib application layers on the host JDK through a forwarding proxy. The crane and paired replay smoke checks passed with both Java writer modes after retries for a dropped connection, a startup page and an HTTP 503. The health route returned HTTP 200, and the served scheduling report matched the packaged file.
- **Portfolio.** Updated the two-page project brief with the Gibraltar replay, the Java scheduler recording and the two UTC windows for the osprey GPS gap overlap. When publishing resumes, build and run the Render Dockerfile in GitHub Actions and verify the hosted atlas over HTTPS. [Deployment guide](DEPLOYMENT.md)

## 2026-12-02 — Replay from a selected GPS gap overlap

- **Replay.** **Replay from overlap start** uses one paired Java command. Each clock starts at the UTC time shown for its route and stops at its original finish crossing. The progress view keeps the full leg. A replay link opens both birds paused at the selected overlap, and returning restores the source comparison.
- **Verification.** Desktop and 320-pixel Chrome matched both start times and finish limits to Java for the osprey pair in both orders, two birds from one season, and the northbound stork and crane pair. The shorter crane replay stopped at 50° N while the stork continued. Reopening and returning from a shared replay restored both clocks and the source selection. All 51 Java tests, 27 frontend tests and six packaged smoke checks passed. [Open the first osprey overlap locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000&seasonLegCompareWith=osprey-2009%2Fosprey-74991&seasonLegCompareOverlap=29650458%2F69250458#season-crossings)
- **Release status.** v2.81 completes the current development scope. Public hosting and verification of the live atlas are the remaining release steps. [Deployment guide](DEPLOYMENT.md)

## 2026-12-01 — Share a selected GPS gap overlap

- **Links.** **Share season ranking** saves both exact elapsed endpoints with the route pair and any open map gap. The loaded pair must contain those endpoints before the atlas opens both UTC windows. A failed route request retains the pending selection for retry.
- **PDF.** Chrome treated the source link as an internal destination when the report was printed from that same shared URL. The report now adds a source parameter in that case so the PDF link opens the atlas with the saved selection.
- **Verification.** Desktop and 320-pixel Chrome restored the four exact UTC timestamps after copying a link, opening the one-page PDF’s source URL, and returning from paired replay. Checks covered swapped and same-season routes, the northbound pair, malformed and stale ranges, and retrying either route. All 51 Java tests, 27 frontend tests and six packaged smoke checks passed. [Open the first osprey overlap locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000&seasonLegCompareWith=osprey-2009%2Fosprey-74991&seasonLegCompareOverlap=29650458%2F69250458#season-crossings)
- **Next.** Open the paired replay at the start of a selected overlap using one Java command.

## 2026-12-01 — Inspect both UTC windows from the overlap timeline

- **Selection.** Choose a band or its entry under **Overlap intervals** to read both routes’ UTC start and end times in table order. The two controls show the same selection, and choosing it again clears the readout.
- **Verification.** The first osprey overlap starts at 18:00 UTC on 17 September 2008 for the first route and at 19:12:09.349 UTC on 10 September 2009 for the second. Both windows match the CSV. Desktop and 320-pixel Chrome checks covered keyboard and touch controls, route swaps, same-season routes, and the northbound pair. All 51 Java tests, 27 frontend tests and six packaged smoke checks passed. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Save the selected overlap in a shared comparison link so it opens with both UTC windows visible.

## 2026-12-01 — Export GPS gap overlaps

- **CSV.** **Download gap overlaps CSV** writes the same intervals shown in the overlap lane. Each row includes exact elapsed endpoints and duration, both route identities in table order and the UTC window calculated from each route’s start crossing. A pair with zero overlap exports the column headers.
- **Verification.** The osprey CSV contains six rows totalling 220,282,604 ms. Its first row reports an 11-hour overlap from 29,650,458 to 69,250,458 ms elapsed and maps it to separate UTC windows in 2008 and 2009. Desktop and 320-pixel Chrome matched independently calculated Java-based intervals for the osprey and northbound pairs. Checks also covered swapped routes, two birds from one season and a gap-free pair. All 51 Java tests, 27 frontend tests and six packaged smoke checks passed. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Make overlaps selectable and show both UTC windows directly in the timeline.

## 2026-12-01 — Highlight overlapping GPS gaps

- **Overlap.** **Both routes in a gap** intersects Java’s gap intervals after aligning the start crossings at zero. The new lane shows the shared intervals and their total duration. **Overlap intervals** lists each elapsed range and its duration.
- **Verification.** The two osprey seasons overlap six times for a total of 220,282,604 ms. The northbound stork and crane pair has one overlap of 18,907,142 ms. Desktop and 320-pixel Chrome matched an independent calculation for both pairs, swapped routes and a same-season pair. Unit tests checked touching boundaries. The gap CSV and PDF checks passed alongside 51 Java tests, 26 frontend tests and six packaged smoke checks. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Export the overlapping intervals with exact elapsed endpoints and both routes’ corresponding UTC times.

## 2026-12-01 — Export the selected routes’ GPS gaps

- **CSV.** **Download GPS gaps CSV** writes the timeline intervals using Java’s exact segment boundaries. Routes follow the comparison table and gaps follow UTC order within each route. Each row includes the start crossing, gap endpoints, elapsed offsets and duration. A gap-free pair produces the column headers.
- **Verification.** The osprey file contained eight rows for Autumn 2008 and six for Autumn 2009. Desktop and 320-pixel Chrome downloads matched Java for swapped and same-season routes, a custom northbound pair and a gap-free pair. The export preserved the selected timeline interval and the open map gap. All 51 Java tests, 25 frontend tests and six packaged smoke checks passed. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Highlight where gaps on the two routes overlap on the shared elapsed-time scale.

## 2026-12-01 — Compare GPS gap timing across two routes

- **Timeline.** Both lanes start at their own crossing and share the longer leg’s elapsed-time scale. The bands use the boundaries between Java’s route segments. The 45° N to 50° N crane leg ends under a quarter of the way across the stork’s lane.
- **Inspection.** Select a band or a **Timeline gap** option to read the exact UTC fixes on either side. This uses the route data already loaded for the map and keeps the route order and the map’s open gap.
- **Verification.** Desktop and 320-pixel Chrome matched the positions, widths and UTC fixes to Java. Checks covered keyboard and touch selection, swapped and same-season pairs, a custom northbound pair, and two routes with zero gaps. The comparison CSV and PDF checks passed alongside 51 Java tests, 24 frontend tests and six packaged smoke checks. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Export both timelines’ gap intervals as CSV with elapsed and UTC endpoints.

## 2026-12-01 — Reopen comparisons from the printed report

- **Source link.** **Open this comparison in the atlas** uses the season-sharing URL for the displayed latitude leg and route order. It captures any open GPS gap when the preview opens. The preview opens the link in a new tab, and Chrome keeps the link in the PDF.
- **Verification.** Desktop and 320-pixel Chrome produced one-page A4 and Letter PDFs. The destination stored in each PDF reopened the selected osprey or northbound stork and crane pair with the same readings. Checks covered an open gap, swapped routes, a same-season pair and parity with **Share season ranking**. All 51 Java tests, 24 frontend tests and six packaged smoke checks passed. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Show both routes’ GPS gaps on a shared elapsed-time scale below the comparison table.

## 2026-12-01 — Print the selected route comparison

- **Report.** **Print route comparison** opens a preview with one north-up map, both crossings in UTC and the same signed changes as the live table. The map uses Java’s route segments already loaded for the comparison, including the breaks and isolated fixes.
- **Paper layout.** The first Letter export moved the source notes to another page. Capping the printed map height and widening the crossing columns kept the full report on one page.
- **Verification.** Desktop and 320-pixel Chrome produced one-page A4 and Letter reports for Osprey 74991 and the 45° N to 50° N stork and crane pair. Checks matched the timestamps to Java and the measurements to the live table, including swapped routes, a same-season pair and retry after a boundary load failure. The replay print and comparison CSV checks passed alongside 51 Java tests, 24 frontend tests and six packaged smoke checks. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Add a source link to the report so readers can reopen the exact route pair in the atlas.

## 2026-12-01 — Export changes between selected routes

- **CSV.** The second row gives the signed changes from the first in percentage points, kilometres, milliseconds and gaps. The table and download share one calculation. The CSV writes unrounded values, preserves a measured zero as `0`, and leaves the distance change blank if either route has zero observed time.
- **Verification.** Desktop and 320-pixel Chrome produced identical CSVs that matched Java for the osprey pair and the 45° N to 50° N northbound stork and crane pair. Checks covered swapping the routes, comparing two birds from one season, and reopening a saved pair. Unit tests covered zero and unavailable changes. All 51 Java tests, 24 frontend tests and six packaged smoke checks passed. [Open the osprey comparison locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Next.** Create a printable comparison report with the map and measurements.

## 2026-12-01 — Show changes between selected routes

- **Change.** The comparison table shows the second route minus the first for GPS coverage, sampled distance, elapsed time and gap count. Swapping routes reverses the signs. Coverage changes use percentage points.
- **Precision.** The calculation uses the readings before display rounding. A distance change requires observed time on both routes. Small changes that would round to zero retain their sign.
- **Verification.** Desktop and 320-pixel Chrome matched the changes to Java for saved, same-season and northbound pairs. Osprey 74991’s 2009 leg had 0.1 percentage points more GPS coverage, 162.7 fewer sampled kilometres, and two fewer gaps than in 2008. Swapping the columns reversed the signs. All 51 Java tests, 23 frontend tests and six packaged smoke checks passed.
- **Next.** Include the route differences in the comparison CSV export.

## 2026-12-01 — Export the selected route geometry

- **GeoJSON.** **Download route GeoJSON** uses the two routes Java already supplied for the active leg. The file keeps their table order, season labels, longitude and latitude coordinates, and UTC times.
- **GPS gaps.** Each continuous segment is a separate feature. A segment with one fix becomes a point. The start and finish points retain their estimated-position flags.
- **Verification.** Desktop and 320-pixel Chrome downloaded identical files for the osprey pair and the 45° N to 50° N northbound stork and crane pair. All 16 osprey fragments and four crossing points matched Java. Checks covered swapped columns, same-season routes, a saved pair, and an isolated fix. All 51 Java tests, 21 frontend tests and six packaged smoke checks passed.
- **Next.** Show the differences between the selected routes’ measurements in the comparison table.

## 2026-12-01 — Export the selected routes’ measurements

- **CSV.** **Download route comparison CSV** writes both selected routes in table order with the season, bird, direction, exact crossing fixes and unrounded Java measurements. The route order column preserves the original order for spreadsheet use.
- **Missing distance.** A leg with no observed time still exports its elapsed time, zero coverage and gap count. The sampled distance field is blank.
- **Verification.** Desktop and 320-pixel Chrome downloaded identical files for Osprey 74991’s two seasons and for the 45° N to 50° N northbound stork and crane pair. Every field matched Java’s readings. Checks covered swapped columns, same-season routes, and reopening a saved pair. All 51 Java tests, 20 frontend tests and six packaged smoke checks passed.
- **Next.** Export the selected routes’ geometry as GeoJSON.

## 2026-12-01 — Carry the source comparison in shared replays

- **Share links.** Both options in **Share comparison** carry the season ranking that launched the replay. The link opens at the saved replay times, and **Return to compared routes** restores the source leg, table and open GPS gap. [Osprey paired replay with return](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&align=elapsed&view=paired&seasonSource=left%3Dfirst%252Flinus-b%26right%3Dmore%252Fredrunner%26chart%3Dlatitude-crossings%26crossingSeason%3Dosprey-autumn-2008%26seasonLegMetric%3Dcoverage%26seasonLegFrom%3D24.5%26seasonLegTo%3D10%26seasonLegCompare%3Dosprey-autumn-2009%26seasonLegCompareMap%3D1%26seasonLegCompareTrack%3Dosprey-2008%252Fosprey-74991%26seasonLegCompareGap%3Dosprey-2008%252Fosprey-74991%252F1221760800000%26seasonLegCompareWith%3Dosprey-2009%252Fosprey-74991&layout=shared&focus=follow&crossingFrom=24.5&crossingTo=10&leftAt=2008-09-17T09%3A45%3A49.542Z&rightAt=2009-09-10T10%3A57%3A58.891Z#paired-replay)
- **Validation.** The source must match the replay’s bird order, leg bounds and direction. The replay still opens if the source is missing or invalid.
- **Verification.** Desktop and 320-pixel Chrome opened both copied links paused and restored Osprey 74991’s route order and selected comparison gap alongside a separate ranking gap. Checks also covered invalid sources and the 45° N to 50° N northbound stork and crane pair. All 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Export the selected routes’ leg measurements as a comparison CSV.

## 2026-12-01 — Return from replay to compared routes

- **Return.** **Return to compared routes** closes both Java sessions and moves focus to **Crossings by season**. It restores the leg, both table columns and the open gap from the moment playback started.
- **State.** The return uses the same ranking selection as **Share season ranking**. An open ranking map, its selected gap, the heatmap and the percentage-point chart can return together. The comparison map fits the full leg.
- **Verification.** Desktop and 320-pixel Chrome returned from live playback on the same page and confirmed that Java closed both sessions. After changing the ranking leg and season, the return restored Osprey 74991’s two routes and the selected 18 September gap. Checks covered a second replay, custom northbound bounds and ordinary replay links. All 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Restore the source season comparison from a shared paired replay.

## 2026-12-01 — Replay compared legs from the season map

- **Replay.** **Replay compared legs** opens both table columns in order on the shared map. Each route contributes its own start and finish crossings to the paired Java command.
- **Sharing.** The replay link opens the two birds paused at their starts and restores the latitude guides and leg progress.
- **Verification.** Desktop and 320-pixel Chrome checked the single paired command and the exact start and finish fixes in Java’s stream. Osprey 74991’s 2009 replay stopped first on the 24.5° N to 10° N leg. Gili and Crane 15015 each finished a custom northbound leg from 45° N to 50° N. The original ranked-leg replay, 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Return from the paired replay to the selected routes and gap on the season map.

## 2026-12-01 — Share two selected routes

- **Share links.** Links restore both highlights and the comparison table in the chosen order. They also reopen the inspected bird’s GPS gap. [Osprey 74991 across two autumn migrations](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000&seasonLegCompareWith=osprey-2009%2Fosprey-74991#season-crossings)
- **Restoration.** Both tracks must belong to the selected seasons and have measurements on the saved leg. A duplicate or stale second route leaves the inspected bird selected. A successful retry can restore a saved route after a temporary request error.
- **Verification.** Desktop and 320-pixel Chrome restored Osprey 74991’s two routes and 11-hour gap, including after swapping columns and using Back and Forward. Checks covered same-season pairs, stale and duplicate tracks, and retrying either season. The existing route comparison controls, 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Open the two selected routes in paired Java replay.

## 2026-12-01 — Compare two selected routes

- **Comparison.** After inspecting a route, **Compare with** adds another visible route to a table of GPS coverage, sampled distance, elapsed time and gap counts. Both highlights match their column swatches. A violet highlight distinguishes the second route when both birds come from the same season.
- **Inspection.** Choosing the second route as the inspected bird swaps the columns and opens its own gap controls. Hiding the season of the second route returns to the single-route readings. Both columns reuse the measurements Java already supplied.
- **Verification.** Desktop and 320-pixel Chrome matched all eight cells for Osprey 74991’s two seasons to Java, including 1,890.6 km and six gaps in 2009 and 2,053.3 km and eight gaps in 2008. Checks covered same-season colours, swapping columns, visibility and leg changes. Existing inspection links, 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Save both selected routes in shared season links.

## 2026-12-01 — Share an inspected comparison route and gap

- **Share links.** **Share season ranking** can save the inspected bird and an open GPS gap on the comparison map. Opening the link restores the highlighted route and gap with the full leg in view. It can also restore a separate gap in the ranking map. [Osprey 74991’s 11-hour gap](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000#season-crossings)
- **Validation.** The link checks the route against both selected seasons and the loaded latitude leg. A stale gap still opens the inspected bird. If its season’s route request fails, retrying can restore the saved inspection.
- **Verification.** Desktop and 320-pixel Chrome copied and reopened route and gap links from both seasons. Checks covered the 11-hour osprey gap, Back and Forward, a stale route or gap, retrying a failed season, and restoring two different gaps on the two maps. The existing gap controls, 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Compare two selected routes’ measurements side by side.

## 2026-12-01 — Inspect GPS gaps on the comparison map

- **Gap details.** Gold markers show the fixes on either side of gaps on the inspected route. Select a marker or use **Inspect GPS gaps** to see the duration and both UTC timestamps. **Fit gap fixes** frames that pair, and **Fit visible routes** restores the overview.
- **Selection.** Changing the bird or leg, or hiding the inspected season, clears the gap. The comparison and ranking maps use the same gap inspector and camera fitting.
- **Verification.** Desktop and 320-pixel Chrome located Osprey 74991’s gap from 17 September 2008 at 18:00 UTC to 18 September at 05:00 UTC and framed both Java fixes. Checks covered touch, keyboard, changing legs and seasons, and a route without gaps. The original ranking map, 51 Java tests, 19 frontend tests and six packaged smoke checks passed.
- **Next.** Share the inspected comparison route and GPS gap in season links.

## 2026-12-01 — Inspect birds on the comparison map

- **Inspection.** Pick a route beneath the map or select it on the map. The picker groups birds by season, and nearby routes show their seasons when several pass through the same spot. The inspected route and crossing markers stand out without moving the camera.
- **Readings.** The inspector uses the ranking’s existing Java measurements for the exact latitude leg. It shows GPS coverage, sampled distance, elapsed time and GPS gap count. Hiding the inspected season or changing legs clears the selection.
- **Verification.** On the 24.5° N to 10° N leg, Osprey 74991’s sampled distance was 2,053.3 km in 2008 and 1,890.6 km in 2009. Desktop and 320-pixel Chrome matched the four readings to Java and checked clicks, touch, overlapping routes and changing legs. Inspection and visibility changes reused the loaded routes. All 51 Java tests, 19 frontend tests, and six packaged smoke checks passed.
- **Next.** Inspect GPS gaps for the selected comparison route.

## 2026-12-01 — Share the comparison map

- **Share links.** **Share season ranking** lists the comparison map when it is open and stores both seasons, the active leg and the direction. The link opens with both sets of routes visible. It can also restore the ranking map, selected GPS gap, coverage heatmap and percentage-point chart. [Osprey comparison map](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1#season-crossings)
- **Restoration.** The link requires a different season from the catalogue and an exact match for the selected latitude leg.
- **Verification.** Desktop and 320-pixel Chrome copied and reopened the map with the same two Java route requests. Checks covered Back and Forward, custom northbound bounds, invalid and closed views, and a link containing the 11-hour osprey GPS gap and all four ranking views. All 51 Java tests, 19 frontend tests, and six packaged smoke checks passed.
- **Next.** Inspect an individual bird’s route on the comparison map.

## 2026-12-01 — Compare two seasons on a shared map

- **Map.** Both seasons share one map for the selected latitude leg and direction. Solid and dashed routes distinguish the seasons, and the map uses the same crossing fixes and GPS gaps as the ranking map. The season buttons toggle visibility, and **Fit visible routes** frames the displayed route sets.
- **Loading.** Opening the map starts two independent requests to Java’s asynchronous season routes endpoint for the exact latitude bounds. Closing it or changing the interval cancels unfinished browser requests. If one request fails, visitors can view the other season and retry the failed request.
- **Verification.** Desktop and 320-pixel Chrome matched the routes, crossing markers, and gaps to Java’s responses. The osprey leg from 24.5° N to 10° N showed two routes per season. Checks covered season visibility, camera fitting, changing legs and seasons, retrying one season, and empty data. The existing ranking map and GPS gap checks also passed, along with 51 Java tests, 19 frontend tests, and six packaged smoke checks.
- **Next.** Save the comparison map in shared season links.

## 2026-12-01 — Open ranked legs from the change chart

- **Navigation.** **View leg** selects the primary season’s latitude interval and moves focus to its ranking heading. The measured leg opens its route map, and the chart marks the active interval.
- **Selection.** Choosing the active leg keeps its selected birds and inspected gap. Choosing a different leg starts a fresh route selection for that interval.
- **Verification.** Desktop and phone-width Chrome opened the 24.5° N to 10° N osprey ranking and map from the chart. Checks covered keyboard focus, exact map bounds, an empty primary leg, an unavailable comparison interval, and reopening the chart and map from a shared link. All 51 Java tests, 19 frontend tests, and six packaged smoke checks passed.
- **Next.** Compare both seasons’ routes for the same leg on a shared map.

## 2026-12-01 — Share the percentage-point chart

- **Share links.** **Share season ranking** captures an open comparison’s percentage-point view. The copied link restores both seasons, the selected latitude settings, and the changes CSV control.
- **Validation.** The change view requires a valid comparison season and a matching latitude leg. An unfamiliar view value opens the coverage counts.
- **Verification.** Desktop and phone-width Chrome restored the osprey chart and CSV control from a copied link. Checks covered Back and Forward, combined map and heatmap settings, and a custom northbound chart. All 51 Java tests, 19 frontend tests, and six packaged smoke checks passed.
- **Next.** Connect the latitude legs in the change chart to the season ranking and map.

## 2026-12-01 — Export coverage changes as CSV

- **Export.** **Download changes CSV** writes one row per latitude leg and coverage band. The file records both seasons’ counts and shares and uses the chart’s percentage-point calculation before display rounding.
- **Intervals.** Each row carries its exact bounds and direction. An unavailable change retains the available season data and leaves the change field blank. Equal shares export a numeric zero.
- **Verification.** Desktop and phone-width Chrome downloaded identical 15-row osprey files. The checks matched Java’s counts, both seasons’ shares, and the unrounded changes. They also covered a custom northbound leg, an unavailable interval, and the separate comparison CSV. All 51 Java tests, 19 frontend tests, and six packaged smoke checks passed.
- **Next.** Restore the percentage-point view when opening a shared comparison link.

## 2026-12-01 — Show coverage changes in percentage points

- **Change view.** **Percentage-point change** shows the comparison season’s share minus the primary season’s share in each band and latitude leg. The bars share a zero position and a scale from −100 to +100 percentage points.
- **Totals.** Each season’s share uses all birds in that season, including birds without a measured leg. A leg with an unavailable interval shows an unavailable result.
- **Verification.** Desktop and phone-width Chrome matched the signed values and bar widths to Java’s counts. The 90–100% band for the osprey leg from 38° N to 24.5° N was 6.7 percentage points higher in autumn 2008 than in autumn 2009. Checks covered season changes, unavailable and equal shares, custom northbound bounds, and the comparison CSV. All 51 Java tests, 18 frontend tests, and six packaged smoke checks passed.
- **Next.** Add a CSV export for the percentage-point changes.

## 2026-12-01 — Export the season coverage comparison

- **Export.** **Download comparison CSV** writes the primary and comparison seasons for each latitude leg in table order. The display and download use the same band counts and bird totals.
- **Intervals.** The CSV records each season’s latitude bounds and direction. An unavailable interval keeps its season total with blank measurement fields. A matched interval with zero measured birds records zeroes and the missing-bird count.
- **Verification.** Desktop and phone-width Chrome downloaded identical six-row osprey files with exact Java counts. Checks covered a custom northbound leg, an all-missing season, and an unavailable interval. All 51 Java tests, 17 frontend tests, and six packaged smoke checks passed.
- **Next.** Show the percentage-point change in each coverage band between the two seasons.

## 2026-12-01 — Share a season coverage comparison

- **Share links.** **Share season ranking** saves the second season when the comparison panel is open and a season is selected. The dialog lists the views included in the link.
- **Restoration.** The link validates the second season against the archive catalogue and opens the comparison on the saved latitude settings. It can restore the coverage comparison, heatmap, and leg map together.
- **Verification.** Desktop and phone-width Chrome reopened the copied 2009 and 2008 osprey comparison, including through Back and Forward. Checks covered closed panels, invalid season choices, a custom northbound leg, and a combined link with the 11-hour osprey gap. All 51 Java tests, 16 frontend tests, and six packaged smoke checks passed.
- **Next.** Export the side-by-side season coverage counts and totals as a CSV.

## 2026-12-01 — Compare coverage distributions between seasons

- **Comparison.** **Compare season coverage** shows two seasons side by side for each latitude leg with the same direction. Each bar divides its coverage counts by the total birds in that season.
- **Loading.** The comparison uses the primary season’s loaded readings and requests the second season through Java’s asynchronous season endpoint. Changing the comparison season cancels the previous browser request. The table matches the returned latitude endpoints before displaying the counts.
- **Verification.** Desktop and phone-width Chrome matched the bars to Java’s readings. On the 38° N to 24.5° N leg, four of six autumn 2009 ospreys and three of five autumn 2008 ospreys had measurements. Checks covered a failed request and retry, rapid season changes, a missing interval, and a custom northbound leg. All 51 Java tests, 16 frontend tests, and six packaged smoke checks passed.
- **Next.** Save the comparison season in shared coverage links.

## 2026-12-01 — Share an open heatmap and highlighted band

- **Share links.** **Share season ranking** saves the open heatmap and its chosen band. A link can restore an open heatmap alongside the leg map, selected routes, GPS gap, and coverage cutoff.
- **Restoration.** The linked leg scrolls into view beside the sticky bird names on a narrow screen. A link with a valid heatmap flag and an unknown band opens the full-colour heatmap.
- **Verification.** Desktop and phone-width Chrome checked copied links, Back and Forward, and combined heatmap and map settings. The 320-pixel view placed the saved 38° N to 24.5° N leg beside the bird names. All 51 Java tests, 16 frontend tests, and six packaged smoke checks passed.
- **Next.** Compare two seasons’ coverage distributions across the same latitude legs.

## 2026-12-01 — Highlight a coverage band in the season heatmap

- **Interaction.** Choose a legend entry to outline matching cells and their count tiles. The live match count includes all latitude legs. Choosing the entry again restores the full colour view.
- **Measurements.** The legend uses the same unrounded Java readings as the coverage summaries. Every cell remains readable, including missing legs and measured zero coverage.
- **Verification.** Chrome at 1,440 and 320 pixels highlighted three osprey cells in the 90–100% band and ten without measured legs. Checks covered an empty band, a measured zero, keyboard focus after clearing, and the complete CSV. All 51 Java tests, 16 frontend tests, and six packaged smoke checks passed.
- **Next.** Restore the highlighted band when opening a shared season heatmap link.

## 2026-12-01 — Summarise coverage bands by latitude leg

- **Column summaries.** Each column shows a bar with one proportional segment per band and exact counts in legend order. The bar counts every bird in the season. The gray segment shows missing legs.
- **Measurements.** The summaries classify Java’s unrounded ratios with the same boundaries as the map and heatmap cells. Measured 0% belongs in the under-50% band. Each summary has a text description with the five counts.
- **Verification.** Chrome at 1,440 and 320 pixels matched every osprey count and bar width to Java’s data. The reference leg from 38° N to 24.5° N had two birds from 50% to under 75%, two at 90% or higher, and two missing. The checks also covered fully missing stork columns, a measured zero, and the heatmap CSV. All 51 Java tests, 16 frontend tests, and six packaged smoke checks passed.
- **Next.** Let readers highlight a coverage band across the heatmap to see which birds account for the totals.

## 2026-12-01 — Export the season coverage heatmap

- **Export.** **Download heatmap CSV** writes one row per bird and latitude leg in heatmap order. It reuses the CSV encoding and precision from the single-leg ranking.
- **Measurements.** A missing leg retains any known crossing fixes and has blank derived measurements. Measured zero coverage retains its observed time and gap count. Each download covers the season’s full set of configured latitude legs.
- **Verification.** Desktop and phone-width Chrome downloaded identical autumn 2009 osprey files with 18 rows, eight measured and ten missing. The checks compared CSV bytes with Java’s data and covered an empty northbound custom leg and a measured zero. All 51 Java tests, 15 frontend tests, and six packaged smoke checks passed.
- **Next.** Summarise each latitude column by its coverage bands so readers can compare measurement quality across legs.

## 2026-12-01 — Compare coverage across latitude legs

- **Heatmap.** The season panel shows coverage for each bird and latitude leg using the Java measurements already loaded for the ranking. Column headings count the measured birds. Missing measurements appear as dashes and measured zero coverage appears as 0%.
- **Selection.** A column heading opens its leg, and a measured cell also selects the bird. Switching to another leg clears the previous pair. The ranking, chart, and map use the heatmap’s selection.
- **Verification.** Chrome at 1,440 and 320 pixels matched Java’s values and coverage bands. The six autumn 2009 ospreys had two, four, and two measured birds across the three reference legs. The checks covered the sticky labels, keyboard and touch, empty columns, a northbound custom leg, and a measured zero fixture. All 51 Java tests, 14 frontend tests, and six packaged smoke checks passed.
- **Next.** Export all latitude-leg readings for the selected season in one CSV.

## 2026-12-01 — Compare sampled distance and GPS coverage

- **Chart.** The scatterplot shows the two Java measurements together. GPS coverage runs from 0% to 100% and sampled distance starts at zero. Birds with measured zero distance appear on the baseline. The ranking carries any birds whose distance is unavailable.
- **Selection.** Point buttons and the nearby chooser update the same replay pair as the map and ranking. The dashed coverage cutoff shows which routes the map includes. Changing it leaves the chart coordinates and replay selection in place.
- **Verification.** Chrome at 1,440 and 320 pixels matched all eight autumn stork points to Java’s measurements and confirmed that chart selection starts a bounded replay of Paqe and Ana. Browser fixtures covered missing distance and a measured zero. All 51 Java tests, 14 frontend tests, and six packaged smoke checks passed.
- **Next.** Show which latitude legs have usable measurements across a season in a bird-by-leg heatmap.

## 2026-12-01 — Inspect season route measurements

- **Route details.** Clicking a route or choosing it from **Nearby routes** shows its GPS coverage and sampled distance beneath the map. The details use the Java measurements already loaded for the ranking, with the same rounding and unavailable-distance label.
- **Inspection.** The **Inspect route** picker and pale outline track the bird independently of paired replay. If the cutoff hides that bird, its outline and measurements return when the route becomes visible again.
- **Verification.** Chrome at 1,440 and 320 pixels matched Java’s readings for osprey and overlapping stork routes. Europa’s autumn 2018 leg from 40° N to 38° N shows 75.4% coverage and 404.2 km sampled. All 51 Java tests, 14 frontend tests, and six packaged smoke checks passed.
- **Next.** Plot sampled distance against GPS coverage for the season leg and connect the points to the same bird selection as the map.

## 2026-12-01 — Filter the season map by GPS coverage

- **Cutoff.** The slider uses the unrounded fraction of each leg covered by GPS observations. Adjusting it updates the existing map layers, including endpoints and gap markers. For the autumn 2018 stork leg from 40° N to 38° N, six of eight routes meet 75% and Linus A alone meets 100%. [Autumn storks at 75%](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=coverage&seasonLegFrom=40&seasonLegTo=38&seasonLegMap=1&seasonLegColours=coverage&seasonLegMinCoverage=75#season-crossings)
- **Replay and sharing.** The ranking flags routes below the cutoff and preserves the replay selection and CSV. Shares save the cutoff, and **Fit season legs** frames the matching birds.
- **Verification.** Chrome at 1,440 and 320 pixels matched route lines and endpoints to Java’s readings, restored shared cutoffs, and cleared a cutoff that hid both osprey routes. All 51 Java tests, 14 frontend tests, and six packaged smoke checks passed.
- **Next.** Surface a route’s coverage and sampled distance on the map so readers can inspect its measurements without scrolling to the ranking.

## 2026-12-01 — Compare GPS coverage on the season map

- **Map.** **Colour by GPS coverage** uses the observed share of elapsed time from Java’s leg measurements. The four bands use cutoffs at 50%, 75%, and 90%. Ranking swatches use the same bands, and selecting a route thickens its line. [Autumn 2018 coverage map](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=coverage&seasonLegFrom=40&seasonLegTo=38&seasonLegMap=1&seasonLegColours=coverage#season-crossings)
- **Sharing.** The link stores the colour setting with the selected routes and inspected gap. The coverage view updates the paint of the existing route segments, including their breaks at GPS gaps.
- **Verification.** Chrome at 1,440 and 320 pixels matched all eight autumn stork colours to Java’s readings. The checks covered all four bands, ranking swatches, route selection, camera position, gap details, shared links, and toggling the colours. All 51 Java tests, 14 frontend tests, and six packaged smoke checks passed.
- **Next.** Let readers filter the map by GPS coverage and see how many measured routes match.

## 2026-12-01 — Share a season map and inspected gap

- **Link.** A link copied with the map open carries the birds in selection order and the inspected gap, identified by its track and first UTC fix. Opening the link fits the map to the leg interval with the saved markers highlighted. [Open the 11-hour osprey gap](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&crossingSeason=osprey-autumn-2008&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegMap=1&seasonLegTrack=osprey-2008%2Fosprey-74991&seasonLegTrack=osprey-2008%2Fosprey-74990&seasonLegGap=osprey-2008%2Fosprey-74991%2F1221674400000#season-crossings)
- **Restore.** The ranking accepts up to two measured tracks and looks for the requested gap in Java’s route segments. For an unavailable gap, the link opens the map with the valid routes.
- **Verification.** Chrome at 1,440 and 320 pixels restored both osprey routes in selection order with the 11-hour gap. The checks covered Back and Forward, empty maps, stale choices, and the existing route and gap controls. All 51 Java tests, 13 frontend tests, and six packaged smoke checks passed.
- **Next.** Add a map view that compares GPS coverage across all measured routes in the season.

## 2026-12-01 — Select season routes and inspect GPS gaps

- **Selection.** The map and ranking use the same two-bird selection. Clicking an overlapping route opens a chooser, and the selected birds are available for paired replay. [Map instructions](../README.md#bird-airspace)
- **Inspection.** Gap details use the last and first fixes on either side of a break in Java’s route segments. The panel shows both UTC times and the duration, enlarges the two markers, and offers a camera fit. A gap picker also supports keyboard access. [Sampling method](../data/README.md#latitude-crossings)
- **Touch.** Double-tap zoom intercepted quick route and gap taps. The season map uses pinch and the zoom buttons, and the gap picker fits within the phone-width panel.
- **Verification.** Chrome at 1,440 and 320 pixels checked route taps, overlap choices, the two-bird limit, keyboard opening, and the exact 11-hour osprey gap. The camera fit and existing Java route rendering passed, along with all 51 Java tests, 13 frontend tests, and six packaged smoke checks.
- **Next.** Let a shared season link reopen the map with the selected routes and inspected gap.

## 2026-12-01 — Map the measured legs across a season

- **Java.** An on-demand endpoint uses the existing cohort workers and measured-leg distance points to split each route at the recorded gap boundaries. Interpolated start and finish fixes use the same coordinates as the ranking and paired replay. [Sampling method](../data/README.md#latitude-crossings)
- **Map.** **Show leg map** plots the whole ranking. The two selected tracks get coloured highlights and rings at their GPS gap fixes. Changing the ranking metric keeps the same routes and camera. [Map instructions](../README.md#bird-airspace)
- **Verification.** Chrome at 1,440 and 320 pixels matched the rendered segments and crossing markers to Java’s eight autumn stork routes. It checked the 11-hour osprey break, route highlighting, camera fit, interval changes, and a failed request retry. All 51 Java tests, 13 frontend tests, six packaged smoke checks, and the season CSV regression passed.
- **Next.** Let readers select a route or inspect a gap directly on the season map.

## 2026-12-01 — Download a season leg ranking

- **Export.** **Download season CSV** records the season, metric, bounds, and every measured track in the visible ranking order. Each row includes both UTC crossings and the full-precision leg readings. The filename identifies the season, interval, and metric. [Export instructions](../README.md#bird-airspace)
- **Formatting.** The season and paired exports share the same crossing fields, UTF-8 encoding, and spreadsheet text escaping. The download is available when the selected interval has measured legs. [Sampling method](../data/README.md#latitude-crossings)
- **Verification.** Chrome at 1,440 and 320 pixels downloaded both eight-row autumn 2018 rankings, a one-row osprey ranking, and the Ana and Paqe ranking. Each CSV matched Java’s measurements. Selecting replay tracks and reopening a shared ranking produced identical downloads, and six paired-leg files matched their previous hashes. All 51 Java tests, 13 frontend tests, and six packaged smoke checks passed.
- **Next.** Plot the season’s measured legs on a map that preserves gaps in the GPS tracks.

## 2026-12-01 — Share a season leg ranking

- **Link.** **Share season ranking** saves the season, direction, bounds, and selected metric. The link retains the two birds from the comparison and opens the ranking directly. [Open the autumn 2018 coverage ranking](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=coverage&seasonLegFrom=40&seasonLegTo=38#season-crossings)
- **Restore.** The panel finds a saved reference interval among the season’s available legs. A custom ranking restores its exact bounds in the custom latitude controls. The link opens the panel and focuses its heading after loading the comparison.
- **Verification.** Chrome at 1,440 and 320 pixels checked copying, reopening a different season from the chart birds, preset and custom intervals, a northbound leg to the equator, malformed links, and Back and Forward. The ranking and replay regression checks passed, along with all 51 Java tests, 12 frontend tests, and six packaged smoke checks.
- **Next.** Export the season leg ranking as a CSV with each track’s measurements and the selected interval.

## 2026-12-01 — Rank migration legs across a season

- **Java.** Each cohort worker measures the requested legs with the same distance and gap rules as individual replay. The season response keeps kilometres, observed time, and gap counts. Concurrent preset requests share one batch per season, direction, and measurement option. [Sampling method](../data/README.md#latitude-crossings)
- **Comparison.** Rank a reference or custom leg by sampled distance or GPS coverage. Both views use the same response, keep the two selected tracks when switching metrics, and can start each replay at its own crossing. [Season controls](../README.md#bird-airspace)
- **Archive.** Eight autumn 2018 storks across three cohorts have a measured leg from 40° N to 38° N. Linus A has 100% GPS coverage, and Europa has the longest sampled distance at 404.2 km. [Open this comparison](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38#comparison-title)
- **Verification.** Chrome at 1,440 and 320 pixels checked both rankings against the API, kept selections when switching metrics, and replayed Ana and Paqe to their exact finish crossings. The original crossing map, retry, and empty states passed. All 51 Java tests, 12 frontend tests, and six packaged smoke checks passed.
- **Next.** Save a season ranking’s season, leg, and metric in a shareable comparison link.

## 2026-12-01 — Print a paired leg comparison

- **Report.** The leg chart and replay open a print preview with two maps, the track names and seasons, UTC crossings, elapsed time, sampled distance, GPS coverage, and gap counts. [Print instructions](../README.md#bird-airspace)
- **Maps.** The preview loads both archived tracks and the existing Natural Earth boundaries on demand. It uses the same Java crossing coordinates and route clipping as replay, with a common approximate scale and no lines connecting GPS gaps. [Sampling method](../data/README.md#latitude-crossings)
- **Verification.** Chrome at 1,440 and 320 pixels opened the chart and replay previews. Both stork and osprey reports fit on one A4 or Letter page with borders and notes intact. The checks covered track-load recovery, focus restoration, and the existing CSV download. All 51 Java tests, 12 frontend tests, and six packaged smoke checks passed.
- **Next.** Extend the season-wide crossing comparison with sampled distance and GPS coverage using Java’s parallel cohort analysis.

## 2026-12-01 — Download paired leg summaries

- **Export.** The crossing chart and leg replay download the same two-row CSV. It records the track and season, UTC crossing times and coordinates, elapsed and observed time, sampled distance, coverage, and GPS gap count. [Download instructions](../README.md#bird-airspace)
- **Measurements.** The browser assembles the file from the crossing and leg measurements Java already supplies. It keeps the precision of the source values and leaves unavailable measurements blank. The selected chart metric and replay times do not change the exported values.
- **Verification.** Chrome at 1,440 and 320 pixels downloaded identical stork files from the chart and finished replay. The osprey rows matched Java’s coverage of 48.31% and 48.43%, with eight and six gaps. The replay frame trace still downloaded, and all 51 Java tests, 12 frontend tests, and six packaged smoke checks passed.
- **Next.** Add a print layout that puts the two leg measurements and route maps on one page.

## 2026-12-01 — Share a matched-scale leg comparison

- **Share.** Both comparison link options carry the matched view when the current ground scales still agree. The link records the two projections alongside the chosen leg and replay times. [Matched stork link](../README.md#bird-airspace)
- **Restore.** The app waits for both cameras in their saved projections, then fits the legs on the reader’s screen. Ana and Paqe measured about 1,039 metres per pixel on desktop and 1,118 on the phone. Reopening through browser history restored the same mixed projections and paused clocks.
- **Verification.** Chrome opened links in both directions between 1,440 and 320 pixels. The checks covered the measured scales, complete legs, replay dates, sharing after changing one camera, and incompatible link settings. All 51 Java tests, nine frontend tests, and six packaged smoke checks passed.
- **Next.** Add a compact export of the two sampled leg summaries.

## 2026-12-01 — Compare separate leg maps at the same scale

- **Map control.** **Fit legs at same scale** frames each leg and uses the wider fit’s ground distance per pixel for both cameras. It measures each projection at the centre of its viewport. [Split stork example](../README.md#bird-airspace)
- **Measurement.** Ana’s globe and Paqe’s flat map both measured about 1,039 metres per pixel in the desktop check. The two views of the longer osprey leg matched within 0.14%. The browser computed the fit from the two camera views.
- **Verification.** Chrome at 1,440 and 320 pixels checked physical scales within 0.5%, complete leg extents, mixed projections, and switching layouts. All 51 Java tests, nine frontend tests, and six packaged smoke checks passed.
- **Next.** Let a comparison link reopen a leg pair at the matched scale.

## 2026-12-01 — Highlight legs on the individual replay maps

- **Layout.** The separate maps draw each route between its own Java crossing coordinates and provide independent **Fit leg** and projection controls. Ana's globe and Paqe's flat map can sit side by side. [Split stork example](../README.md#bird-airspace)
- **Replay.** The layout switch keeps the same Java sessions and leg timeline. The gap controls frame the recorded fix on the selected bird’s map, and **Resume legs** still uses both finish crossings. Comparison links restore the layout and leg. [Release scope](ROADMAP.md#v232--highlight-legs-on-the-individual-replay-maps)
- **Verification.** Chrome at 1,440 and 320 pixels checked exact clips, mixed projections, layout changes during playback, reopened links, and the GPS gap fix camera. All 51 Java tests, seven frontend tests, and six packaged smoke checks passed.
- **Next.** Offer a common map scale for comparing the shapes of two legs in the separate views.

## 2026-12-01 — Highlight sampled legs on the map and globe

- **Map.** The chosen leg uses Java’s exact crossing coordinates and the archive’s separate route segments. Solid colour shows the portion covered at each confirmed replay time. The route ahead is dashed, with faint full migration trails for context. **Fit leg** frames both highlighted routes. [Local stork example](../README.md#bird-airspace)
- **Rendering.** MapLibre keeps the clipped route geometry in its source while playback updates the completed sections and moving tips. The first osprey gap separates the line at both recorded fixes. [Sampling method](../data/README.md#latitude-crossings)
- **Verification.** Chrome at 1,440 and 320 pixels checked both projections, exact crossing endpoints, partial and finished routes, and the return to full migration trails. All 51 Java tests, six frontend tests, and six packaged smoke checks passed.
- **Next.** Show the same leg highlight in the individual replay maps.

## 2026-12-01 — Show sampled distance during leg replay

- **Java.** The leg analysis records the cumulative distance at each fix and both clipped crossing coordinates in the same pass that calculates the total. Gap boundaries have identical distances. [Sampling method](../data/README.md#latitude-crossings)
- **Replay.** Each lane shows elapsed time and sampled distance on separate scales shared by both birds. The raw fixes put the 2008 osprey at 259.3 km throughout its first 11-hour gap and at 259.4 km halfway through the next segment. The readings follow the Java-confirmed clocks. [Saved osprey comparison](../README.md#bird-airspace)
- **Verification.** Chrome at 1,440 and 320 pixels checked the gap plateau, interpolation, common distance scale, and the exact 285.1 km and 317 km stork totals. All 51 Java tests, four frontend tests, and six packaged smoke checks passed.
- **Next.** Highlight the sampled portion of the chosen leg on the map and globe.

## 2026-12-01 — Continue migration legs from paused fixes

- **Replay.** **Resume legs** continues from the two confirmed paused times, including times opened from a share link. The paired Java play command carries each bird’s own finish crossing. If the 2009 osprey has already finished, its clock stays there while the 2008 clock advances. [Saved near-finish comparison](../README.md#bird-airspace)
- **Stream delivery.** The control waits for the revision from the last paired command on both streams. In the browser check, releasing the 2009 seek frame left the control disabled until the 2008 frame arrived. [Replay API](../README.md#replay-api)
- **Verification.** Chrome at 1,440 and 320 pixels checked both stream revisions, pause and resume, the saved clocks, and both exact finish times. All 51 Java tests, two solar geometry tests, and six packaged smoke checks passed.
- **Next.** Show how much recorded route distance each bird has covered within the leg alongside elapsed progress.

## 2026-12-01 — Open the GPS fixes on either side of a gap

- **Gap controls.** **Before gap** and **After gap** use the exact UTC fixes already returned by Java. One paired seek pauses both clocks at the same leg elapsed time, with the shorter leg capped at its finish. The first 2008 osprey fix can be inspected while the 2009 replay is inside a gap. [Saved osprey comparison](../README.md#bird-airspace)
- **Map and sharing.** The camera frames the selected fix after the two streams confirm their positions. **Use both current replay times** saves the paused clocks and latitude guides.
- **Verification.** Chrome at 1,440 and 320 pixels checked keyboard and touch selection, both delivery revisions, a failed seek and retry, the shorter leg’s finish, and reopened links. The selected fix stayed visible when switching to the globe. All 51 Java tests, two solar geometry tests, and six packaged smoke checks passed.
- **Next.** Let users continue a leg from a fix they have opened, using each bird’s existing finish crossing.

## 2026-12-01 — Show GPS gaps during leg replay

- **Replay.** The timelines below the shared map align both legs by elapsed time. Hatched bands show longer GPS gaps, and each playhead uses the latest time confirmed by Java. Expand **GPS gap times** to read both boundary fixes and the gap duration. [Saved replay inside a gap](../README.md#bird-airspace)
- **Java.** The leg response returns the same intervals it skips when summing sampled distance. The raw GPS timestamps for Osprey 74991 show eight gaps in 2008 and six in 2009 between 24.5° N and 10° N. The fix between consecutive gaps remains a valid recorded position. [Sampling method](../data/README.md#latitude-crossings)
- **Verification.** Chrome at 1,440 and 320 pixels checked the gap bands, the UTC readings, a saved clock inside a gap, the recorded fix at a gap boundary, and both bounded finishes. All 51 Java tests, two solar geometry tests, and six packaged smoke checks passed.
- **Next.** Let the gap list open the bordering fixes on the shared map.

## 2026-12-01 — Compare distance and GPS coverage between crossings

- **Leg comparison.** The chart switches between elapsed time, sampled distance, and GPS coverage using one response per bird. The selected metric is saved in comparison links. Ana’s sampled route from the equator to 2° S is 285.1 km, and Paqe’s is 317 km. Both have full coverage under the six-hour rule. [Local example](../README.md#bird-airspace)
- **Java.** The bird crossing endpoint can include clipped leg measurements. The 2008 osprey leg from 24.5° N to 10° N contains 90 hours of longer GPS gaps, leaving 48.3% coverage and 2,053.3 sampled kilometres. An independent calculation from the archived CSVs matched the Java results. [Sampling method](../data/README.md#latitude-crossings)
- **Verification.** Chrome at 1,440 and 320 pixels checked the coverage bars, metric switching, shared links, and bounded playback from the distance view. All 50 Java tests, two solar geometry tests, and six packaged smoke checks passed.
- **Next.** Show where longer GPS gaps fall within a replayed leg.

## 2026-12-01 — Set a shared replay speed

- **Playback.** At the default of one recorded day per second, Ana and Paqe both finish the equator-to-2° S leg in under a second. At 3 h/s, the longer leg takes about eight seconds. Set the pace before launch or from the shared replay controls. Both chart and replay links save the pace. [Local example](../README.md#bird-airspace)
- **Java.** The paired speed command samples the monotonic clock once while holding both session locks. It anchors each clock at its current point and retains each playback boundary. The diagnostics record delivery from both streams. [Replay API](../README.md#replay-api)
- **Verification.** Chrome at 1,440 and 320 pixels checked the mid-leg speed change, each exact finish, paused link restoration, command retry, and browser history. All 48 Java tests, two solar geometry tests, and six packaged smoke checks passed. The smoke checks exercised both virtual and platform stream writers. [Roadmap](ROADMAP.md#v225--set-a-shared-replay-speed)

## 2026-12-01 — Replay migration legs between custom latitudes

- **Comparison.** The optional finish field adds a second parallel, and switching direction swaps the two latitudes. Ana took 21 h 45 min from the equator to 2° S, and Paqe took 22 h 56 min, rounded to the minute. The season map switches boundaries from one response. [Local example](../README.md#bird-airspace) · [Sampling method](../data/README.md#latitude-crossings)
- **Java and replay.** Both crossing endpoints validate the direction and return the boundaries in order. The paired command uses each bird’s own start and finish time. Shared links restore both guides and paused starts. [Replay API](../README.md#replay-api)
- **Verification.** Chrome at 1,440 and 320 pixels checked both durations, map updates, invalid order, missing crossings, two exact finish frames, and saved guides. All 47 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Compare crossings at custom latitudes

- **Java.** The pair and season endpoints accept a single latitude from −90 to 90 at up to two decimal places. The existing sampling rule finds the first crossing in the chosen direction. Custom season requests run a fresh group analysis batch, and reference profiles use the existing cache. [Replay API](../README.md#replay-api)
- **Browser.** The custom field applies to both crossing views. Ana and Paqe’s equator positions are 37.20° E and 38.41° E. Links can restore a signed latitude, its map guide, and both replay times. [Local example](../README.md#bird-airspace)
- **Verification.** Checked Java’s results against the archived fixes at 0°, 2° S and 15.25° N in both directions. Chrome at 1,440 and 320 pixels checked validation, season map coordinates, signed guides, saved clocks, and restoration of the reference chart. All 47 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Map a whole season’s crossing positions

- **Map.** The season timeline can open a basemap with all sampled positions at its selected latitude. The points use Java’s crossing longitudes and share the timeline’s pair selection. A click or tap near several points opens the birds’ names so closely spaced crossings can be selected at the same zoom. [Autumn stork example](../README.md#bird-airspace)
- **Rendering.** The first screenshots showed the legend updating ahead of the point colours. MapLibre now uses the track key from each point’s properties as its feature ID, so the rendered points keep the timeline’s selection state.
- **Verification.** Chrome at 1,440 and 320 pixels matched the eight points at 38° N to Java’s coordinates, selected the overlapping Mirabell and Redrunner points, and restored both saved replay times. The timeline could still open the pair when the map download failed. All 46 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Compare latitude crossings across a whole season

- **White storks.** Eight of the 15 autumn 2018 tracks have sampled southbound crossings at 38° N. Mirabell and Redrunner’s estimated times differ by 3 min 44 s. The season timeline puts both on one UTC scale and opens their exact times on the shared map. [Local example](../README.md#bird-airspace) · [Sampling method](../data/README.md#latitude-crossings)
- **Java.** Each group runs in the existing bounded analysis pool. `CompletableFuture` joins the group profiles, and matching requests share one batch per season and direction. The timeline requests the profiles when opened and reuses them when changing latitude. [Replay API](../README.md#replay-api)
- **Verification.** Matched 74 sampled crossings and 246 empty entries across all 40 tracks in eight seasons. Chrome at 1,440 and 320 pixels checked chronological order, retry, filters, exact paired replay times, and the saved guide. All 46 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Show selected crossings and leg progress on the map

- **Map and globe.** A single crossing draws one latitude guide. Playing a leg draws distinct start and finish guides, and a shared link restores them alongside the two paused times. The comparison checks saved latitudes against the sampled crossings for the selected birds and direction. [Local example](../README.md#bird-airspace)
- **Java clocks.** Each bar uses its confirmed replay time as a fraction of the elapsed leg. The 2009 osprey leg reached 100% while the 2008 leg was still running. Delaying a seek verified that the bar holds until Java confirms the new time. [Sampling method](../data/README.md#latitude-crossings)
- **Verification.** Chrome at 1,440 and 320 pixels verified both rendered projections, independent finishes, restored guides, and invalid or unavailable saved latitudes. The phone check exposed long season labels wrapping across four lines. Stacking the bars kept each osprey label on one line. All 45 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Compare and replay the time between crossings

- **Comparison.** Adjacent sampled crossings give elapsed times on a shared scale. From 24.5° N to 10° N, Osprey 74991 took 7 d 6 h 6 min in 2008 and 6 d 1 h 26 min in 2009, rounded to the minute. **Play both legs** follows both birds, and the default share link opens them paused at their leg starts. [Local comparison](../README.md#bird-airspace) · [Sampling method](../data/README.md#latitude-crossings)
- **Java.** A paired `play` can now take distinct start and end times for each replay. Java validates both windows before restarting either clock and anchors both at the same monotonic instant. The shorter 2009 leg stopped at its interpolated 10° N crossing while the 2008 replay continued. [Replay API](../README.md#replay-api)
- **Verification.** Chrome at 1,440 and 320 pixels checked both durations, map follow, missing crossings, both final positions, a restart in the same sessions, and saved start times. The packaged API check verifies that an out-of-range window leaves both sessions unchanged. All 45 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Resume two routes from their current positions

- **Java.** One `resume` command samples both session clocks under their existing ordered locks. Each keeps its current position and playback speed and runs through its own final fix. A finished session stays at that fix. [Replay API](../README.md#replay-api)
- **Browser.** **Resume both** uses the current positions. **Play both** starts from the selection on the shared slider. The command timeline shows when each stream delivered the resume. The 24.5° N example resumes at Osprey 74991’s crossing in each year. [Local example](../README.md#bird-airspace) · [Command diagnostics](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Chrome at 1,440 and 320 pixels confirmed exact opening times, equal elapsed progress at the same speed, both stream deliveries, and a second resume from the paused times. A finished bird stayed at its final fix while the other advanced. All 44 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Open shared replays directly in the comparison

- **Browser.** Saved paired replays and the Java demo open in **Compare journeys**. The page loads the two selected tracks and their saved replay state. **Open migration atlas** returns to the full atlas. Choosing a sampled fix opens its exact time in the atlas, and Back restores the saved pair. Chart-only links open inside the full atlas. [Local demo](../README.md#bird-airspace)
- **Java writers.** The previous two-tab check reached six HTTP/1.1 streams because each tab also opened the full atlas replay. The writer pool now reports four active writers with the osprey comparison and stork-and-crane demo open together. With both tabs open, the osprey pair accepted a seek and Linus B played independently in the demo. Collapsing the comparison releases its two writers.
- **Verification.** Chrome at 1,440 and 320 pixels confirmed two-tab playback, exact saved times, navigation, catalogue retry, and fallback for an unknown bird. Earlier comparison links, the scheduling demo and latitude crossings passed their browser checks. All 43 Java tests, two solar geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Compare where journeys cross a latitude

- **Java.** Finds the first crossing in the selected direction at each of four reference latitudes. It estimates longitude and time between neighbouring fixes within the six-hour limit and keeps exact GPS fixes when they land on the latitude. Both years of Osprey 74991 have a sampled crossing at 24.5° N and a gap at 38° N. [Sampling method](../data/README.md#latitude-crossings)
- **Browser.** Requests both tracks’ crossings in parallel, shows the longitudes on one scale, and opens both replays at their own crossing times. The comparison link can save the direction and both times. [Local comparison](../README.md#bird-airspace)
- **Verification.** Matched 74 sampled crossings and 246 empty entries across all 40 tracks in both directions. Chrome at 1,440 and 320 pixels verified parallel requests, retry, saved links, and a single Java command seeking both open replays. The saved-link check closes the original tab before reopening because two localhost tabs filled six HTTP/1.1 connections with replay streams. All 43 Java tests, two geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Compare winds on the 2009 osprey routes

- **Archive.** Added 50,508 NOAA vectors at 850 hPa for August through November 2009. The existing osprey grid covers every fix in all six tracks. Repeated the download and export to confirm the same SHA-256. [Coverage and regeneration](../data/README.md#historical-wind)
- **Replay.** Both Osprey 74991 fixes use the 10° N, 15° E grid point. The 2008 frame’s reading is 3.6 m/s toward southwest, and the 2009 frame’s is 4.7 m/s toward west. The shared arrows can follow either date while the readings use each Java clock. [Local comparison](../README.md#bird-airspace)
- **Verification.** Matched all 122 served fields and checked 712 daily and 158 along-track samples against the archived fixes and vectors. Matched 176 daily readings across 46 stopovers. Chrome at 1,440 and 320 pixels verified the two frame samples, independent seeks and arrow dates, globe view, and saved links. All 42 Java tests, two geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Follow six ospreys in autumn 2009

- **Archive.** Checked the pinned Dryad study for tags with August–November 2009 coverage from Europe to Africa. Java imports the six resulting tracks on their own virtual thread. The export adds 9,208 fixes, 9,051 altitude readings, and three tags new to Bird Airspace. [Archive and reproduction](../data/README.md#autumn-2009)
- **Replay.** Featured journeys opens Osprey 94757’s Atlantic coast fix with the altitude layer on. The shared comparison opens the last November fix of Osprey 74991 in each of two years. [Local journeys](../README.md#bird-airspace)
- **Verification.** All three osprey exports reproduced byte for byte. The 9,208 fixes and 9,051 heights matched Java’s track and altitude responses, and Java’s 2,671 night fixes matched the browser’s solar calculation. Chrome at 1,440 and 320 pixels checked the featured replay, the season labels on the shared globe, and both saved replay times. All 42 Java tests, two geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Draw GPS altitude along the route

- **Map and globe.** The GPS altitude layer connects consecutive measured fixes within the six-hour GPS gap limit. Line colours use the mean of the two measurements, and the dots show the original readings. A line changes from dashed to solid when that bird’s replay reaches its final fix. [Altitude sources and method](../data/README.md#gps-altitude)
- **Comparison.** Offset the two altitude lines on the shared map so overlapping routes can be distinguished. Each bird uses its own replay clock. Individual fixes stay clickable and the existing altitude links open the new layer. [Local comparison](../README.md#bird-airspace)
- **Phone layout.** The layer buttons covered the crane route on the 320-pixel globe. Moving the layer controls below the map leaves more room for the route.
- **Verification.** Chrome at 1,440 and 320 pixels matched 2,771 segments and 2,934 readings to the two Java tracks. The shared map updated one trail after an independent seek. The globe, saved links, altitude inspector and day-and-night controls passed. All 42 Java tests, two geometry tests and six packaged smoke checks passed.

## 2026-12-01 — Share a view of the recorded Java experiment

- **Report.** Added the measurement method and full capture revision to the report itself, alongside public Java API and study references. A hosted copy can share the selected worker count and elapsed time using its own URL. [Hosting instructions](DEPLOYMENT.md#host-the-recorded-scheduling-report)
- **Hosting.** Checked that the GitHub repository is private and has no Pages site. The static preview serves the built report as a single `index.html`. The live atlas still needs a host for its Spring Boot process.
- **Verification.** Chrome at 1,440 and 320 pixels played both recordings from disk with zero network requests. The static preview copied and restored the three-worker run at exactly 601 ms in a fresh browser context and matched both executors’ task and frame counts to the capture. The jar served the same HTML byte for byte. All 42 Java tests, two geometry tests, and six packaged smoke checks passed.

## 2026-12-01 — Play the Java scheduling timeline

- **Browser.** The online comparison and offline report use the same playback control. The cursor advances at half speed through Java’s measured intervals. Moving the slider or closing the live panel pauses playback, and replaying from the end resets the cursor to zero. [Playback method](REPLAY_BENCHMARK.md#live-writer-comparison)
- **Frames.** The table counts frames through the selected time, and the dots fill at their measured timestamps. At 200 ms in the bundled one-worker trial, the virtual executor had generated 45 of 75 frames with 15 tasks running. The platform executor had generated 3 of 75 with one running and 14 waiting. [Recorded report](REPLAY_BENCHMARK.md#recorded-scheduling-report)
- **Verification.** Chrome at 1,440 and 320 pixels checked playback, pause, seek, and restart against both recordings with zero network requests. The first phone check found the five-column table overflow. Smaller type and padding keep the columns visible at 320 pixels. A fresh 15-stork run in each writer mode confirmed the frame counts and that Linus B’s live stream continued while the chart played. All 42 Java tests, two solar geometry tests, and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46604421741)

## 2026-12-01 — Find recorded night fixes

- **Java.** Classifies every recorded GPS fix using the same UTC minute and solar horizon as the map. The per-track endpoint returns total and nighttime fixes, the first night fix time, and gaps in UTC day coverage. The browser requests the two tracks in parallel.
- **Browser.** The **Night fixes** chart uses a fixed 0–100% scale. Both UTC calendar and elapsed alignment use the first recorded timestamp for each sampled day. The list gives the counts behind each point and opens the day’s first night fix with the shaded layer active. [Local comparison](../README.md#bird-airspace)
- **Verification.** Matched 2,887 daily summaries for 34 tracks to the browser’s solar calculation. The 76,515 recorded fixes included 23,052 at night, with nine breaks between sampled dates. Chrome at 1,440 and 320 pixels verified parallel requests, retry, both alignments, share restoration, and the Java seek to Linus B’s 02:00:41 UTC fix on 12 September 2018. All 42 Java tests, two geometry tests, and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46602767113)

## 2026-12-01 — Compare daylight across two replay clocks

- **Maps.** Each separate map shades night at its own replay minute. On the shared map, **Night shading follows** selects the background clock, and the two readings use each bird’s own timestamp and position. Switching the layer preserves the map’s current view.
- **Sharing.** Comparison links save the daylight layer, the shared shading clock, and both independently saved replay times. A comparison of the same crane across two seasons uses the season names in the shading selector. [Local comparison](../README.md#bird-airspace)
- **Verification.** Chrome verified the separate maps and shared globe at 1,440 and 320 pixels. Switching the shared shading clock visibly changed the map, seeking Linus B left the crane's shading time in place, and a fresh tab restored the shared settings and both times. The two solar geometry tests, 39 Java tests, and six packaged smoke checks passed across the virtual and platform writer runs. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46601171486)

## 2026-12-01 — See day and night on a journey replay

- **Map.** Added a night layer over terrain and beneath labels and routes in the single-journey map and globe. It follows the replay minute. The readout sits below the map to give the flight path more room on a phone and labels light at the bird’s usable position. The map uses the solar zenith at the geometric horizon. [NOAA solar position equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF)
- **Sharing.** Journey links preserve the layer alongside the archived time. The examples show Linus B at a nighttime fix in Germany and in daylight at Gibraltar. [Local journey links](../README.md#bird-airspace)
- **Verification.** Checked the night geometry against the solar horizon at 80,238 locations and added equinox and date-line cases to CI. Chrome verified that the map darkens at Linus B’s nighttime fix, a Java seek updates the daylight label, the shared link restores the layer, and the layer shows an unavailable position through a GPS gap. Map and globe checks passed at 1,440 and 320 pixels. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46599591443)

## 2026-12-01 — Download the tested scheduling report from GitHub Actions

- **Packaging.** Manual **Replay container** runs now extract the portable HTML from the jar copied out of the tested image. The report and its SHA-256 checksum get a separate download named by build commit and attempt. [Download instructions](DEPLOYMENT.md#download-the-recorded-scheduling-report)
- **Verification.** Ran the workflow’s Bash packaging commands locally against the tested jar. Both checksums matched, the report matched the frontend build byte for byte, and the ZIP round trip preserved it. Packaging stopped when a fixture jar lacked the report. The manual GitHub run uploaded both downloads. The downloaded checksums matched and the downloaded jar passed its paired replay check. [GitHub artifacts](https://github.com/CristianCalauz/bird-airspace/actions/runs/46597302742#artifacts)

## 2026-12-01 — Open recorded Java scheduling runs offline

- **Capture.** Recorded the 15-stork workload with one and three platform workers from source commit `ca6cfcd` on Eclipse Temurin 25.0.5.1+2. The capture preserves both executors’ task intervals, thread IDs, and frame times. [Capture method](REPLAY_BENCHMARK.md#recorded-scheduling-report)
- **Browser.** Reused the live chart in a standalone HTML report. Its elapsed-time slider and recording selector interpret the bundled runs from disk. The atlas build packages the same file for serving from the jar. [Report location](../README.md#bird-airspace)
- **Verification.** Chrome opened the final file offline at 1,440 and 320 pixels with zero network requests. Both recordings matched the 300 frame marks and the task counts at each tested time. The jar served a byte-identical file. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46596069533)

## 2026-12-01 — Share a reproducible scheduling setup

- **Browser.** Comparison links now restore the workload and platform worker count along with the selected birds, times, and open panels. Added direct links to the 15-stork experiment with one and three workers. Visitors press **Run writer comparison** to collect fresh Java timings. [Local scheduling links](../README.md#bird-airspace)
- **Navigation.** The scheduling panel uses the comparison’s route state. Following history to a different setup clears the previous result and aborts its browser request when still pending.
- **Verification.** At 1,440 and 320 pixels, Chrome restored a 15-stork, three-worker share and matched each saved replay time to Java’s first paused frame. Older and invalid links opened with the default setup, and visiting or navigating between setups kept the trial idle until Run. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46594156367)

## 2026-12-01 — Inspect task states at a shared time

- **Browser.** Added an elapsed-time slider to completed writer comparisons. Both charts mark the chosen time, each stork’s row shows its state, and the table counts waiting, running, and finished tasks for both executors. The browser derives these values from the report’s start and finish timestamps. [Measurement method](REPLAY_BENCHMARK.md#live-writer-comparison)
- **Verification.** In one 15-stork run at 204 ms, all 15 virtual tasks were running. The platform pool had one running and 14 waiting. Chrome matched the cursor, counts, and row labels to the Java timings at the start, finish, and intermediate points at 1,440 and 320 pixels. A shorter platform label kept the phone table readable. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46592776333)

## 2026-12-01 — Compare scheduling across the autumn stork archive

- **Java.** Added a workload containing all 15 Autumn 2018 storks across the four cohorts. Each executor receives the same track keys and builds five frames per bird. The full season has a seven-second budget and shares the same one-run limit as the three-stork trial. [Measurement method](REPLAY_BENCHMARK.md#live-writer-comparison)
- **Browser.** Added the workload selector and hatched the time from submission to task entry. Wide screens show both executors side by side with matching axes. The two charts stack on phones. [Local scheduling demo](../README.md#bird-airspace)
- **Verification.** In one local 15-stork run, the virtual executor finished in 305.9 ms with 15 tasks overlapping. The single platform worker reused one thread and finished in 4,068.5 ms. Chrome matched the waits and frame dots to Java at 1,440 and 320 pixels. A simultaneous trial received HTTP 429 and a fresh trial succeeded after completion. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46591212729)

## 2026-12-01 — Trace Java threads and frames in the scheduling experiment

- **Java.** The existing three-stork experiment now reports the JVM thread ID for each task. It records the monotonic generation time and archived replay time for each of the five frames, using the same timing origin for both executors. [Measurement method](REPLAY_BENCHMARK.md#live-writer-comparison)
- **Browser.** Labelled each bar with its Java thread ID and placed a dot at every frame generation time. The charts show which storks shared a platform thread and how long each waited to start. [Local scheduling demo](../README.md#bird-airspace)
- **Verification.** One platform worker reused its thread for all three storks. The virtual executor used three distinct threads. At 1,440 and 320 pixels, Chrome matched each displayed thread ID, dot position, and replay timestamp to the Java response for all three pool sizes. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46589709811)

## 2026-12-01 — Play each bird from its live frame timeline

- **Browser.** Put each bird’s play and pause controls beside its frame arrivals. The controls send commands to the map’s Java replay session and reflect its playback and writer state. The controls also work while the timeline holds a frozen capture. [Local demo](../README.md#bird-airspace)
- **Verification.** The first browser run caught the release status reaching the map before the timeline. Both controls now update before the browser paints. Chrome verified individual and shared playback, frozen captures, writer release and resume, and saved replay times at 1,440 and 320 pixels. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46588489022)
- **Deployment.** Checked the previous Render hostname and received HTTP 404 with `no-server`. The published checks still need a service URL assigned by the host. [Deployment checks](DEPLOYMENT.md#verify-the-deployment)

## 2026-12-01 — Open the live Java demo from a portfolio link

- **Demo.** The atlas button and tour card now use `/?demo=java#paired-replay`. The link focuses the paired controls and opens the live frame timeline for Linus B and Crane 15015. A second link opens the scheduling experiment so a reviewer can run the same stork workload on virtual threads and a fixed pool. [Local demo links](../README.md#bird-airspace)
- **Sharing.** Comparison links save which of the timeline, writer pool, and scheduling panels are open. The same link can save both Java-confirmed replay times and opens each bird paused. Closing the timeline clears its capture. Closing the writer pool stops its polling.
- **Verification.** Chrome exercised both launch links and matched both restored times to the first paused frames sent by Java at 1,440 and 320 pixels. Three virtual tasks overlapped in both scheduling runs. The fixed pool ran one or three tasks at once as configured. The timeline regression check, 39 Java tests, and all six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46587107160)
- **Deployment.** Recorded the two portfolio launch URLs for use with the service origin assigned by the host. [Deployment checks](DEPLOYMENT.md#verify-the-deployment)

## 2026-12-01 — Winds on the cranes’ spring return

- **Archive.** Exported 12,331 NOAA vectors at 850 hPa across all 59 spring dates. Spring and autumn wind files both rebuilt byte for byte on the same grid. [Coverage and checksums](../data/README.md#historical-wind)
- **Replay.** Enabled the spring wind overlay, stopover series, and wind charts. Crane 15015’s autumn and spring sessions each carry a sample for their own UTC date on the shared map. [Local comparison](../README.md#journey-links)
- **Phone.** The same tag’s full name and season crowded the selected date out of the arrow menu. The menu uses the season and UTC date for that comparison. The map legend and sample cards show the full names.
- **Verification.** Matched all 59 Java fields, 118 daily route samples, 19 along-track samples, and 72 daily readings across eight stopovers. Chrome checked both map layouts, the globe, wind request recovery, and a fresh visit to the two-date link at desktop and 320-pixel widths. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46585552128)

## 2026-12-01 — Follow two cranes back to Lithuania

- **Archive.** Exported 3,874 spring 2017 fixes for Cranes 15015 and 16121. Rebuilt both crane CSVs byte for byte and matched every retained spring time, position, and altitude to the pinned Movebank file. [Source and reproduction](../data/README.md#spring-2017)
- **Java.** The spring cohort gets its own virtual-thread import and season analysis. The atlas now holds 76,515 fixes across 34 seasonal tracks from 32 birds.
- **Browser.** Featured Crane 15015’s 1 March fix over Germany. Crane 16121 was still in Spain at a fix less than three minutes later. Comparisons between the same tag’s tracks show the season in the map legend, replay controls, and diagnostics. [Local comparison links](../README.md#journey-links)
- **Verification.** Matched all 3,874 fixes in the packaged Java responses, plus the new import report, coverage, and pair ranking. Chrome checked map and globe, the two same-tag sessions, an independent seek, and share restoration at desktop and 320-pixel widths. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46583701176)

## 2026-12-01 — Download a frozen Java frame trace

- **Capture.** Added a browser CSV download for the displayed ten-second window. It includes Java’s writer mode, connection, wait, and elapsed time, alongside the historical replay time and browser arrival. [Trace columns](REPLAY_BENCHMARK.md#frame-trace-csv)
- **Intervals.** The chart and CSV use the same pairing logic. The download sorts both lanes by arrival and keeps blank interval cells where a playing pair crosses a pause, writer change, or command boundary.
- **Verification.** Matched all 50 desktop rows and 51 phone rows to decoded Java events and plotted marks. A second download matched byte for byte during playback. Replacing one bird removed its lane from the export and kept the other lane’s rows. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46581813294)

## 2026-12-01 — Compare Java and browser frame spacing

- **Java.** Each event frame now carries the elapsed time from writer start to frame assembly. The monotonic clock starts again with each writer connection. Creation and command responses keep their existing format.
- **Browser.** The live timeline can plot intervals between consecutive playback frames in the same writer and revision. Java and browser intervals share a scale, and freezing the timeline holds both series. [Measurement method](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Held a batch of crane events in the browser before delivering them together. The largest desktop intervals for that bird were 110.9 ms in Java and 612.7 ms in the browser. At 320 pixels they were 76.3 ms and 633.4 ms. Matched the bars to the decoded events and checked that the first frame on a new writer draws no interval. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46580319327)

## 2026-12-01 — Watch two Java streams on one timeline

- **Diagnostics.** Added one arrival timeline for both Java event streams. It uses the browser’s monotonic clock, with a tick for a playback frame, a circle for a paused frame, and a diamond when the observed writer connection changes. [Local Java demo](../README.md#bird-airspace)
- **Capture.** The timeline and shared-command timing both subscribe to the same decoded events. The timeline collects only while its panel is open and retains at most 256 receipts per bird. Freezing holds the displayed ten-second window while new events continue into the buffer.
- **Platform pool.** With two workers, the atlas and one paired bird occupied both slots. The queued bird’s lane stayed empty until the first paired writer was released. Releasing the second writer then let the first session resume with a new writer marker.
- **Verification.** Compared plotted arrivals with decoded Java events at desktop and 320-pixel widths. Held a paired command’s HTTP response until both lanes showed frames, then verified that both command delivery timings still resolved. Checked freeze, continued playback, replacement of one bird, and reopening the panel. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46578972000)

## 2026-12-01 — Compare winds from two Java replay dates

- **Java.** A bird-scoped replay can opt into a daily wind sample. Java takes the sample from the same timestamp and position as the frame, after releasing the replay state lock. The first response, command responses, and both writer modes use the same sampler. The paired player opts in when it opens a bird with wind coverage, so switching the reading date keeps that stream connected.
- **Browser.** The shared map can show both frame samples with their UTC dates, while the arrows follow the selected map date. The two readings remain available when the arrow request fails. The compare link saves the setting and can restore both replay times. [Compare the ospreys on two dates](../README.md#bird-airspace)
- **Verification.** Chrome matched both dates, readings, and ring locations to Java frames at desktop and 320-pixel widths. Seeking one bird while the map followed the other required no extra field request. Checked a GPS gap, arrow retry, share restoration, and same-session history navigation. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46577360536)

## 2026-12-01 — Read the winds near replay positions

- **Map.** Added local wind speeds, downwind bearings, and model coordinates below the wind legend. Rings use each bird’s colour and nest when both positions round to the same grid point. [Osprey replay](../README.md#bird-airspace)
- **Sampling.** The readings reuse the wind field Java already serves for each map. The shared map keeps both birds’ positions when the selected wind date changes. A GPS gap or a position outside the field gives a reason in place of a reading. [Sampling method](../data/README.md#historical-wind)
- **Verification.** Matched the speeds, bearings, and grid coordinates to the Java responses and live replay frames. Chrome checked separate dates, the shared map and globe, coincident grid points, GPS gaps, and out-of-grid positions at desktop and 320-pixel widths. The same two replay streams stayed open through the map changes. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46575938086)

## 2026-12-01 — Add historical winds to the 2008 osprey routes

- **Data.** Exported 50,508 NOAA daily vectors at 850 hPa from August through November. The 2008 and 2011 files reproduced byte for byte. The same grid covers both the Senegal and Chad endpoints. [Grid, source, and checksums](../data/README.md#historical-wind)
- **Java.** Matched all 122 fields, 604 daily route samples, 142 along-track samples, and 209 readings across 54 stopovers to the vectors and GPS fixes.
- **Browser.** Seeking Osprey 80938 changes its wind date while Osprey 74991 stays paused. The shared map can follow either bird’s date. A link with both current replay times also restores the wind source. [Local wind comparison](../README.md#bird-airspace)
- **Verification.** Chrome checked independent wind dates, wind request recovery, map and globe views, stopover charts, and share links at desktop and 320-pixel widths. Both Java replay sessions stayed connected. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46574566559)

## 2026-12-01 — Follow five more ospreys across Africa

- **Archive.** Added 6,905 fixes from five tags in the pinned Dryad version. Both osprey exports reproduced byte for byte. An independent check matched every retained position and altitude field, including 68 fixes with missing altitude. [Source and reproduction](../data/README.md#autumn-2008)
- **Java.** The cohort imports on its own virtual thread and contributes ten pairs to the autumn 2008 analysis. The atlas now holds 72,641 fixes for 32 birds.
- **Browser.** The archive’s same-time comparison opens Osprey 74991 in Chad and Osprey 80938 in Senegal. The recorded positions are 3,421 km apart at 15:00 UTC on 30 November 2008. [Local comparison](../README.md#bird-airspace)
- **Phone.** The longer track-group name widened the selector beyond 320 pixels, and the Chad position fell under the projection controls. The selector now fits the available width and the shared map leaves room for its controls.
- **Verification.** Matched all 6,905 fixes in the packaged Java responses. Chrome checked the featured fix, the import timeline, and both replay sessions on map and globe at desktop and phone widths. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46573118758)

## 2026-12-01 — Share two independent replay times

- **Sharing.** The existing link uses the shared slider’s target. **Use both current replay times** adds both last confirmed Java timestamps, captured together when the dialog opens. A released stream contributes its last confirmed frame. The link stays fixed while playback continues. [Local replay example](../README.md#bird-airspace)
- **Restoration.** A new tab opens two paused Java sessions. History navigation within the same bird pair reuses both sessions and sends one paired seek with the two saved times. Two valid archive timestamps are required for this mode. A missing or out-of-range value restores the shared target.
- **Verification.** Chrome reopened the stork and crane at different timestamps, then used Back and Forward on the same sessions. A UTC-aligned pair restored the saved dates and kept its shared UTC target for **Seek both**. Checked clipboard copy on desktop and manual selection at 320 pixels. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46571395935)

## 2026-12-01 — Inspect and replay an altitude fix

- **Map.** Clicking or tapping picks the nearest plotted altitude fix within 12 screen pixels. The globe checks that the point is on its visible side. A ring marks the selection, and the card shows the recorded altitude, UTC time, and vertical reference. [MapLibre projection API](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#project)
- **Browsing.** At a crane stopover, two readings can fall within one pixel. **Browse fixes** starts at the last measured reading at or before the replay’s last fix, or at the first reading if the replay is earlier. The previous and next buttons step through measured points in timestamp order.
- **Replay.** Inspecting a fix leaves the transport alone. **Pause at this fix** uses the existing Java seek command for the selected bird. On the shared map, seeking the osprey’s 0 m fix left the crane at its prior timestamp. The seek button becomes available again after a released stream resumes.
- **Verification.** The layer controls covered the map’s centre at 320 pixels, so they now use two columns at phone widths. Chrome checked map and globe, the crane’s −81 m reading, keyboard browsing, and the paused Java responses on desktop and at 320 pixels. All 39 Java tests and six packaged smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46570238037)

## 2026-12-01 — Map recorded GPS altitude

- **Map.** The new layer colours recorded crane and osprey fixes in four altitude bands. The shared map keeps each study’s vertical reference beside its bird name and uses the bird’s route colour for point outlines. Journey and comparison links restore the layer. [Data and colour bands](../data/README.md#gps-altitude)
- **Verification.** Matched 2,934 plotted points for Crane 15015 and Osprey 52029 to Java’s track responses, including recorded zero and negative readings. The osprey’s ten fixes with missing altitude kept their horizontal positions. A comparison with Linus B displayed altitude for the crane only.
- **Browser.** Chrome checked separate and shared maps, share links, and uninterrupted Java sessions on desktop and at 320 pixels. The globe’s overview feature query returned no hits, so the check matched source data and checked the palette in the rendered pixels. All 39 Java tests and six packaged replay smoke checks passed. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46568417078)

## 2026-12-01 — Change the platform pool size in the browser

- **Java.** The comparison accepts one, two, or three platform workers. The workers meet at a barrier during warm-up so the measured run starts after the whole pool is ready. Both executors still build five frames for the same three storks. [Live comparison method](REPLAY_BENCHMARK.md#live-writer-comparison)
- **Browser.** Each timeline reports the largest number of tasks that overlapped. In one desktop run per setting, the platform pool finished in 808 ms, 526 ms, and 281 ms as its worker count increased. Across those runs the virtual-thread batch finished in 267–274 ms.
- **Verification.** Chrome checked the selector, task bars, retry, and cancellation on desktop and at 320 pixels. Both replay connections stayed open. All 39 Java tests and six packaged smoke checks passed. GitHub verified all supported pool sizes and invalid counts with both stream writer modes. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46566384826)

## 2026-12-01 — Download the tested Java atlas

- **Packaging.** A manual run of **Replay container** exports the JAR from the image after the crane and paired replay checks pass in both writer modes. The workflow packages the JAR with its SHA-256 checksum, names the download by commit and attempt, and keeps it for 14 days. [Download and run instructions](DEPLOYMENT.md#download-the-tested-jar)
- **Verification.** The frontend build and all 39 Java tests passed. The standalone JAR passed the stork, crane, and paired smoke checks with virtual and platform writers. With a Docker test double, the packaging script produced a byte-identical JAR and a matching checksum and called container removal when copying failed.
- **Release check.** GitHub built the image, ran both Java writer modes, and published the ZIP. Its SHA-256 digest and the extracted JAR’s checksum matched. The downloaded JAR passed all six local replay smoke checks. [GitHub Actions run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46565035588)

## 2026-12-01 — Show which way the birds travelled

- **Map.** The new layer places arrows along the archived GPS routes in timestamp order, using the same sequences and six-hour gaps as the replay trails. Journey and comparison links include the layer. [Paqe’s southbound route](../README.md#bird-airspace)
- **Shared routes.** One set of arrows disappeared where Ana and Paqe’s routes ran close together at 320 pixels. Staggered spacing and a small offset made both colours visible.
- **Verification.** Matched Paqe’s paths to the Java track response and checked the rendered orientation in all four directions. Chrome checked overlapping tracks, the globe, link restoration, and both live replay connections on desktop and at 320 pixels. All 39 Java tests and the packaged smoke checks passed in both writer modes.

## 2026-12-01 — Compare historical winds on paired replay maps

- **Separate maps.** At elapsed day 45, Linus B shows the wind field for 13 September 2018 and Paqe shows 19 August 2017. Seeking Paqe changes only his field. A failed field can retry while the other stays visible. [Paired wind example](../README.md#bird-airspace)
- **Shared map.** **Wind date follows** chooses which bird controls the arrows and keeps that choice when switching layouts. Comparison links restore the layer and the selected bird. The map uses the available field when only one bird has wind coverage.
- **Verification.** Chrome checked the legends, a cancelled request, independent retry, the globe, and link restoration on desktop and at 320 pixels. Both Java replay connections stayed open through the layout and layer switches. All 39 Java tests and the packaged smoke checks passed in both writer modes.

## 2026-12-01 — Winds from Kosovo to Tanzania

- **Data.** Exported 74,568 daily wind vectors at 850 hPa for all 239 UTC dates in Ana and Paqe’s archive. The exporter requests a slice from each calendar year. Both the new file and the existing autumn 2018 file regenerated byte for byte. [NOAA coverage and reproduction](../data/README.md#historical-wind)
- **Browser.** Wind now follows the Kosovo to Tanzania replay across New Year and powers the daily wind, along-track, and stopover views. At 320 pixels the wind key covered part of the globe, so it now sits below the map.
- **Verification.** Matched every vector, 478 daily wind samples, 197 along-track samples, and 75 daily readings across 35 stopovers. Chrome checked the map and globe at desktop and phone widths, cancellation on a fast seek, and both wind charts. All 39 Java tests and the packaged smoke checks passed in both writer modes.

## 2026-12-01 — Follow Ana and Paqe from Kosovo to Tanzania

- **Archive.** Added 17,560 retained fixes from 5 July 2017 through 28 February 2018. The same 30-minute UTC sampling follows the birds through their autumn migration and first winter in Tanzania. The exporter verifies the source file and still reproduces the spring 2016 cohort byte for byte. [Study, licence, and reproduction](../data/README.md#autumn-2017)
- **Java.** The eighth GPS archive loads on its own virtual thread. Both birds are available in the season’s coverage grid and closest-pair index. The atlas now holds 65,736 fixes for 27 birds.
- **Verification.** Matched all new fixes to the source and the Java track responses. Chrome checked Paqe’s featured fix, the globe, share restoration, and independent paired playback on desktop and at 320 pixels. All 39 Java tests and the packaged smoke checks passed in both writer modes.

## 2026-12-01 — Compare Java writer scheduling in one browser run

- **Java.** Both executors build five advancing frames apiece for Charlie, Hansi, and Linus B. The first trials included a delay while the platform worker started, so the comparison now waits for each executor to complete an empty task before starting the clock. The comparison uses its own executors and admits one run per JVM. [Timing method](REPLAY_BENCHMARK.md#live-writer-comparison)
- **Browser.** The paired diagnostics plot six task intervals on the same scale. In a local run the three virtual tasks overlapped and finished in 308.5 ms. The one-worker pool ran them in order and finished in 848.6 ms. The existing Java streams stayed connected while Linus B played and Crane 15015 remained paused.
- **Verification.** Chrome matched the bars to the JVM timestamps on desktop and at 320 pixels. It checked busy and failed requests, retry, and cancellation when hiding diagnostics. Three concurrent requests admitted one run. All 39 Java tests and both packaged smoke checks passed in both writer modes.

## 2026-12-01 — Start the replay while the map is loading

- **Build.** The JavaScript entry fell from 1,445.30 kB to 363.26 kB in the Vite production build, or from 404.82 kB to 110.50 kB with gzip. The separate 1,078.61 kB renderer and its stylesheet download alongside the GPS archive. [Vite async chunks](https://vite.dev/guide/features.html#async-chunk-loading-optimization)
- **Browser.** The map frame keeps its height while the renderer loads. The timeline can seek and the Java stream can deliver frames in that interval. A renderer error leaves the track summary and paired distance available. [Frontend plan](ROADMAP.md#v180--start-the-replay-while-the-map-is-loading)
- **Verification.** Chrome held the map request while Linus B’s replay advanced to the next day, then attached the map to the same session. The 135 m stork sample still displayed with the renderer blocked and framed correctly on the map and globe when it loaded. The track summary also worked with WebGL disabled. Checked touch at 320 pixels. All 39 Java tests and both packaged smoke checks passed in both writer modes.

## 2026-12-01 — Release a Java writer from the paired replay

- **Java.** A release request detaches the specified writer and wakes it if it is waiting for the next frame. The session retains its paused time and revision. Repeating the old request after reconnection leaves the new writer attached. [Replay API](../README.md#replay-api)
- **Browser.** A paused bird can release and resume its stream from the paired diagnostics. The map holds its displayed position while the stream is released. Each new connection records its own time to a fresh frame. [Writer handoff steps](REPLAY_BENCHMARK.md#live-writer-pool)
- **Verification.** At 320 pixels the platform pool showed two active writers and one queued. Releasing a bird moved the queued stream onto the freed worker, and resuming restored the original session and paused time. In virtual mode all three streams attached without a queue. Chrome also checked keyboard operation, resuming with diagnostics closed, and recovery after session removal. All 39 Java tests and both packaged smoke checks passed in both writer modes.

## 2026-12-01 — Inspect the live Java writer pool

- **Java.** The writer executor tracks when each task starts and exits. The new endpoint reports active tasks and samples the platform queue alongside its fixed capacity. [Live writer pool method](REPLAY_BENCHMARK.md#live-writer-pool)
- **Browser.** **Live Java writer pool** is available in the main diagnostics and paired replay demo. It retries failed reads and stops polling when closed.
- **Verification.** Two streams showed one active task and one queued task with a one-worker platform pool. Ending the first stream let the second attach and drained the queue. Virtual mode showed two active tasks and an empty executor queue for the same setup. Chrome verified both at 320 pixels, automatic recovery, cancellation of a pending read, and the paired panel. All 39 Java tests and packaged smoke checks in both modes passed.

## 2026-12-01 — Show ground speed in paired replays

- **Replay.** **Show ground speed** loads each bird’s profile independently. The separate maps share a colour scale, and the shared map labels both readings. At elapsed day 20 plus 12 hours, Linus B’s interval reads 27.3 km/h and Crane 15015’s reads 52.6 km/h. [Local comparison](../README.md#bird-airspace)
- **State.** The profile stays with its replay when changing map layouts. A failed profile can retry while the other remains visible, and a GPS gap clears only the affected bird’s speed readout. Comparison links save the layer and exact selected time.
- **Verification.** Compared the separate and shared map sources with Java’s segment records. Chrome checked independent playback, an independent profile retry, bird replacement, and the shared link at 320 pixels. All 39 Java tests and packaged smoke checks in both writer modes passed.

## 2026-12-01 — Compare daily ground speed

- **Java.** The new daily profile reuses the daily movement totals and divides each day’s distance by its sampled hours. The response retains the first contributing fix, sample duration, interval count, and gaps. [Sampling method](../data/README.md#ground-speed)
- **Browser.** **Ground speed** opens two profiles in parallel and plots them by calendar date or time since each bird’s first fix. Comparison links preserve the chart. Linus B’s 12 September average was 11.7 km/h, and the sample list opened his first contributing interval on the speed map.
- **Verification.** Matched 1,683 daily averages from 46,465 intervals for all 25 birds. Chrome checked both alignments, retry, empty profiles, link restoration, and the exact map jump at 320 pixels. All 39 Java tests and the packaged smoke checks in both writer modes passed.

## 2026-12-01 — Colour routes by ground speed

- **Java.** The ground-speed endpoint divides the great-circle distance between consecutive fixes by elapsed hours. The six-hour gap limit is inclusive, and valid intervals can cross midnight UTC. [Sampling method](../data/README.md#ground-speed)
- **Browser.** The selected route uses four speed colours on the map and globe. The readout follows the Java replay’s current interval. **Share journey** saves the layer. The phone preview exposed a legend overlapping the map centre, so the legend now sits below the map. [Local Gibraltar journey](../README.md#bird-airspace)
- **Verification.** An independent calculation matched 46,735 segments for all 25 birds, including 270 across midnight. Linus B’s Gibraltar interval reads 44.9 km/h. Chrome checked exact interval changes, a GPS gap, retry, cancelled requests, and mobile link restoration. All 38 Java tests and packaged smoke checks in both writer modes passed.

## 2026-12-01 — Follow both birds on the shared map

- **Camera.** **Follow both birds** uses the two replay positions and reframes as a bird approaches the edge. The shared view holds its framing while a position is unavailable. A pan, zoom, or route fit gives the visitor control. [Local comparison link](../README.md#bird-airspace)
- **Playback.** Chrome tracked Linus B and Redrunner from their 135 m sample to Gibraltar, held through Redrunner’s GPS gap, and reframed when both positions returned. Playing Linus B left Redrunner paused and preserved both Java stream connections.
- **Verification.** Checked Map and Globe, resize, manual zoom and keyboard pan, one-time fits, old and new comparison links, and the packaged atlas at 320 pixels. Single-bird follow, all 37 Java tests, and the packaged smoke checks in both writer modes passed.

## 2026-12-01 — Show Java’s GPS archive imports

- **Java.** Startup now keeps the observed thread type, elapsed times, and validation counts from each GPS import. The atlas exposes the report for the current process at `/api/archive-imports`. All seven tasks reported virtual threads, and their recorded intervals overlapped in both local starts. [Startup timing method](REPLAY_BENCHMARK.md#gps-archive-imports)
- **Browser.** **GPS archive imports** loads on demand under **Java replay diagnostics**. A shared time axis shows when each file was processed, and the text lists the retained fixes and birds by group. Opening, retrying, and reopening the chart preserved the replay connection.
- **Verification.** Matched 48,176 retained fixes for 25 birds to all seven source files and verified zero invalid rows or duplicate timestamps. Chrome checked the chart against the Java timings on desktop and at 320 pixels. All 37 Java tests and the packaged smoke checks in both writer modes passed.

## 2026-12-01 — Watch parallel season analyses during replay

- **Browser.** The paired Java replay demo now sends the closest-pair rankings, daily counts, and close-day rankings together for the first bird’s season. Each result shows how it obtained the index and gives Java and browser timings. A missing timing header still leaves the query result and its browser timing visible. [Demo and timing method](REPLAY_BENCHMARK.md#season-analysis-timing)
- **Java.** Each cold run recorded one index build and two requests joining that build. Repeating the run recorded three cache hits. The panel uses the existing analysis executor and timing headers. Linus B’s stream continued delivering playback while Crane 15015 stayed paused on the same connection in both writer modes.
- **Verification.** Matched all three results to the live responses. Chrome checked partial failure, retry, a season change, the existing day chart and shared timeline, and touch at 320 pixels. All 37 Java tests and both writer modes passed the packaged smoke checks.

## 2026-11-30 — Download the dates behind a pair timeline

- **Browser.** **Download timeline CSV** saves the entire applied UTC date range at the chosen threshold, even when the selected date is a gap. At 320 pixels the pair name and sample count stack above the timeline, leaving room for long bird names. [Local timeline example](../README.md#bird-airspace)
- **Java.** The CSV uses the existing asynchronous pair history. It preserves the distance and UTC sample time, includes the estimate flag, and writes a dated row with blank sample fields through gaps. The smoke check requests both formats with two replay streams open and verifies that the analyses reuse one index build. [API and format](../README.md#replay-api) · [Smoke check](DEPLOYMENT.md#verify-the-deployment)
- **Verification.** Compared 7,623 CSV rows with the JSON histories for all 117 pairs across four seasons. Chrome checked keyboard and 320-pixel touch downloads. All 37 Java tests and the packaged smoke checks in both writer modes passed.

## 2026-11-30 — Follow the selected bird with the replay camera

- **Camera.** **Follow bird** uses the position shown by the main replay. It keeps the current zoom as it moves and holds through a GPS gap. Dragging, keyboard panning, or fitting the routes returns camera control to the visitor. [MapLibre camera API](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#jumpto)
- **Links.** **Share journey** includes the follow setting so a viewer can open the same bird and archived moment with the camera following it. [Local Gibraltar example](../README.md#bird-airspace)
- **Verification.** Chrome compared the camera center with the fixes from Linus B’s live Java replay through zoom and projection changes. Redrunner’s 7 September gap held the camera in place and the next usable sample resumed tracking. The packaged link and toggle passed at 320 pixels with reduced motion. All 37 Java tests and both replay writer smoke checks passed.

## 2026-11-30 — Share a pair’s exact timeline date

- **Browser.** **Share pair timeline** keeps the pair, threshold, bird and UTC date filters, list or matrix view, and selected day. The link expands and focuses the timeline. A pair below the first six rows becomes visible when its link opens. [Local gap example](../README.md#bird-airspace)
- **Verification.** Chrome restored Linus B and Redrunner’s 7 September 2018 GPS gap and the 10 September sample in fresh tabs. The 10 September replay opened at 04:30:06 UTC, and Back restored the timeline selection. Reversed bird keys, invalid filters, and the manual-copy fallback at 320 pixels passed. All 37 Java tests and the packaged smoke checks in both writer modes passed.

## 2026-11-30 — Inspect the dates behind a close-day ranking

- **Java.** Each date returns its closest shared sample or a gap. Java computes the longest run of consecutive dates at or below the threshold from the same season index used by the rankings. [Replay API](../README.md#replay-api)
- **Browser.** **Show dates** opens the pair’s timeline and lets visitors replay any date with a sample. At a 10 km threshold from 7 to 12 September 2018, Linus B and Redrunner had a gap on the 7th, close samples on the 8th and 9th, and farther samples on the next three dates.
- **Verification.** Checked all 117 pair histories against 341 daily rankings across four seasons. Added a Java test for runs interrupted by both missing coverage and farther samples. All 37 Java tests passed. Chrome checked retry, switching pairs, and an exact replay on touch at 320 pixels. Both writer modes passed the concurrent analysis smoke check. [Smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Rank pairs by close days

- **Java.** The recurring ranking counts each pair’s closest sample once per UTC date and keeps the number of days with shared samples. It sorts by close days, using closest distance and earliest time for ties. This query shares the existing season `CompletableFuture`. [Replay API](../README.md#replay-api)
- **Browser.** **Rank pairs by close days** applies the current bird and UTC date filters. From 7 to 12 September 2018, Mirabell and Redrunner met the 10 km threshold on all five days with shared samples. Their row opens the estimated 14 m separation at 15:00 UTC on 11 September.
- **Verification.** Matched recurring results against 341 daily rankings across all four seasons. Checked inclusive thresholds, empty ranges, retry, and the exact replay link at 320 pixels. All 36 Java tests and packaged smoke checks passed. The ranking, daily counts, and recurring queries shared one index build while both replay streams were open in each writer mode. [Smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Count close samples by UTC date

- **Java.** The daily count and ranking endpoints share the season’s `CompletableFuture`. Each date uses one minimum per pair and counts samples at or below 1, 10, and 100 km. Dates inside the archive with zero shared samples stay in the series. [Replay API](../README.md#replay-api)
- **Browser.** **Daily pair counts** charts comparable pairs and the subset within the chosen threshold. The chart opens the matrix for a selected date and keeps the bird filter. On 8 September 2018, Linus B had shared samples with twelve other storks, including two at a sampled separation of 1 km or less.
- **Verification.** Matched 341 archived dates and 18 filtered dates to their rankings across four seasons. Chrome verified lazy loading, retry, threshold changes, exact map samples, and touch at 320 pixels. All 36 Java tests passed. The packaged count and ranking requests shared one build while both replay streams were open, including with both platform writer slots occupied. [Smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Feature the stork matrix in the Atlas tour

- **Browser.** **Find the closest stork pairs** opens the matrix for 7–12 September 2018. The thumbnail comes from that filtered matrix. Of 105 possible pairs, 90 have a shared sample. Mirabell and Redrunner’s closest sampled positions were an estimated 14 m apart at 15:00 UTC on 11 September. [Local Atlas tour](http://localhost:8080/#atlas-tour)
- **Verification.** Chrome opened the preset by keyboard and in a new tab, then opened the exact top sample on the paired map. Clearing the dates kept the same Java index build time and showed all 105 pairs. The tablet and 320-pixel layouts, 36 Java tests, and packaged checks in both writer modes passed.
- **Public launch.** The Render Blueprint passed the local schema check. Deployment requires a connected Render workspace with access to the repository. The live smoke guide now includes opening the tour card and clearing the dates to check that Java reuses the index. [Deployment guide](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Share a season ranking

- **Browser.** **Share rankings** saves the season, bird, applied UTC dates, and list or matrix view. A shared link opens the panel and makes its first Java request with those filters. Back from a sample restores the shared settings. [Local matrix example](../README.md#bird-airspace)
- **Mobile.** In a dated matrix, an offscreen missing-sample label expanded Chrome’s layout viewport from 320 to 1,125 pixels. Positioning the label within its matrix cell kept scrolling inside the table so the entire share dialog fit on screen.
- **Verification.** Chrome checked clipboard copying and manual selection, one-sided dates, malformed links, Back, and the exact 09:00 UTC Linus B–Mirabell sample. The share flow passed at 320 pixels. All 36 Java tests and the packaged checks passed in both replay writer modes.

## 2026-11-30 — Compare distances in a season matrix

- **Browser.** **Distance matrix** shows each pair once, with colour bands for distance and markers for estimates and missing GPS samples. Selecting a bird leaves its comparisons in one row. Frozen headers keep the bird names visible while scrolling.
- **Java.** Switching between the ranked list and the matrix reuses the ranking response. Both views open the same UTC replay, coverage sample, and map framing. [Closest pairs by season](../README.md#bird-airspace)
- **Verification.** Matched 117 pair cells across four seasons to their API results. Checked date and bird filters, empty ranges, and exact map links by keyboard and at 320 pixels. All 36 Java tests and the packaged virtual and platform writer smoke checks passed.

## 2026-11-30 — Show when Java shares an index build

- **Java.** The season ranking’s `Server-Timing` header reports how the request used the shared `CompletableFuture`, the original build duration, and the time spent on this ranking. The browser shows these values in **Java season analysis**. [Timing method](REPLAY_BENCHMARK.md#season-analysis-timing)
- **Local trial.** Two Chrome tabs shared the autumn stork index build of 285.929 ms. A later bird-and-date request reused that index and spent 0.768 ms on its ranking. With both platform writer slots occupied, one request built the index and two joined it. All three reported the same 281.096 ms build.
- **Verification.** A held analysis worker made the three request states reproducible in the Java tests. All 36 tests and the packaged crane and paired checks passed in both writer modes. Chrome matched the readout to the API on desktop and at 320 pixels, including a response from which the timing header was removed.

## 2026-11-30 — Find the closest sampled pairs for one bird

- **Java.** Bird and date filters share the same season `CompletableFuture`. The ranking checks the cohort-qualified track key against the season, skips pairs that exclude the chosen bird, and reports how many possible partners it has. [Replay API](../README.md#replay-api)
- **Browser.** **Bird in pair** keeps the applied UTC dates when you switch birds. For Linus B on 8 September 2018, 12 of 14 possible pairs have a shared sample. The closest was an estimated 15 m from Mirabell at 09:00 UTC. Each row opens both birds on the map at its sample time.
- **Verification.** Matched 80 bird-filtered responses across four seasons. Chrome checked superseded requests, empty results, season resets, exact map links, and touch at 320 pixels. All 36 Java tests passed. Concurrent whole-season, date, and bird queries also passed with both platform writer slots occupied. [Packaged smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Rank pairs within a UTC date range

- **Java.** The season future now caches each pair’s daily samples. Both inclusive date bounds use that index and retain the selected sample’s day in the full pair chart. The whole-season response stays cached with the index. [Replay API](../README.md#replay-api)
- **Browser.** **Apply dates** updates the ranking and **Clear dates** restores the season. From 7 to 12 September, 90 of the 105 autumn stork pairs have a usable sample. Mirabell and Redrunner’s top sampled separation is an estimated 14 m at 15:00 UTC on 11 September 2018.
- **Verification.** Compared date-filtered responses with the individual charts for all 117 pairs across four seasons. Checked single-day, open-ended, reversed, and empty ranges, exact map links, and touch at 320 pixels. The packaged ranking check also passed with both platform replay writer slots occupied. All 36 Java tests passed. [Smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Find the closest sampled pairs in a season

- **Java.** The ranking reuses the same UTC sampler as the pair chart and returns one result per unordered pair with a shared sample. Requests for a season share a `CompletableFuture` running on a pool of at most two analysis workers. Completed results stay in memory for the bundled archive, and failed results can be retried. [Replay API](../README.md#replay-api)
- **Browser.** **Closest pairs by season** loads on demand and links directly to the corresponding chart sample and framed map. The 15 autumn storks have 105 sampled pairs. The first result puts Charlie and Hansi’s estimated positions under 1 m apart at 19:00 UTC on 30 July 2018.
- **Verification.** Matched 117 pairs across four seasons to the pair endpoint. Eight simultaneous cold requests for the autumn ranking finished while the sole platform replay writer was occupied and a second stream was queued. Chrome checked retry, season switching, precise links, and touch at 320 pixels. All 35 Java tests passed. [Packaged smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Frame both replay positions

- **Browser.** **Fit both positions** frames the current GPS fixes or estimates on the shared map. The paired map can reach zoom 15, which separates the two markers in the 135 m sample. **Fit all routes** returns to the route overview.
- **Tour.** The new stop opens Linus B and Redrunner at 14:00 UTC on 8 September 2018 with both positions framed. The thumbnail comes from that rendered map. [Close-up example](../README.md#bird-airspace)
- **Verification.** Chrome checked the map and globe, the route overview reset, keyboard and 320-pixel touch, a GPS gap, and share links. Both birds kept their Java replay sessions through the camera changes. All 34 Java tests passed.

## 2026-11-30 — Find the closest sampled positions

- **Java.** The closest mode selects each day’s minimum from the same whole-hour and shared-window boundary points returned by the coverage endpoint. It picks the earlier sample on ties and preserves days with missing coverage as gaps. [Replay API](../README.md#replay-api)
- **Browser.** **Jump to closest sample** selects the lowest point on the chart. Among the UTC samples for Linus B and Redrunner, the closest estimated positions were about 135 m apart at 14:00 UTC on 8 September 2018. The chart, coverage panel, and map show distances under a kilometre in metres. [Chart example](../README.md#bird-airspace)
- **Verification.** Matched 228 daily minima to the coverage samples for the storks in both orders, two cranes, and a stork–crane elapsed comparison. Chrome checked matching chart and map distances, exact share links, session reuse, and touch at 320 pixels. All 34 Java tests passed, including equal distances and an isolated shared fix.

## 2026-11-30 — Show GPS coverage within a shared UTC date

- **Java.** The coverage endpoint places both tracks on the selected UTC date, intersects their usable GPS windows, and returns the distance at each shared boundary and whole hour. Its offsets are measured from midnight UTC. [Replay API](../README.md#replay-api)
- **Browser.** On 12 September, Linus B and Redrunner share coverage from 04:30:06 to 18:00:53 UTC. The 14:00 sample shows about 68 km and includes an estimated position. Opening a sample moves both replay clocks to that instant, and a share link restores the selected point and coverage panel. [Gibraltar example](../README.md#bird-airspace)
- **Verification.** Independently checked the windows on 104 dates and 1,633 distance samples from the stork and crane CSVs. Chrome checked lazy loading, missing coverage, paired seeks, link restoration, and touch at 320 pixels. All 33 Java tests passed.

## 2026-11-30 — Chart separation by UTC date

- **Java.** Calendar sampling uses one timestamp for both birds on each overlapping UTC date. The sampler clips the first and last dates to the shared recording span and uses the replay’s interpolation and gap rules. [Replay API](../README.md#replay-api)
- **Browser.** Select **Calendar date** in **Replay separation** and open a sample on the shared map. The stork example has positions on 61 of 62 dates with first shared position sampling. The 12 September sample is 113 km at 04:30:06 UTC. [Chart example](../README.md#bird-airspace)
- **Verification.** Compared 186 samples against the archived fixes across midnight and first-position modes and both bird orders. Chrome checked exact initial timestamps and paired seeks, chart and map links, disjoint dates, and touch at 320 pixels. All 32 Java tests passed.

## 2026-11-30 — Replay two birds at the same UTC time

- **Java.** A shared play can start both sessions at the same timestamp and stop both at the end of their overlap. Java validates the requested window for both tracks before applying the command with one monotonic clock sample. [Replay API](../README.md#replay-api)
- **Browser.** **Same UTC time** gives overlapping tracks a shared slider. The link example puts Linus B and Redrunner 68 km apart near Gibraltar at 14:00:32 UTC on 12 September 2018. Linus B is at a recorded fix and Redrunner’s position is estimated from adjacent fixes. [Gibraltar example](../README.md#bird-airspace)
- **Verification.** Chrome checked exact link restoration, a zero UTC clock gap after seeking, the common playback cutoff, rejection outside the overlap, session reuse, and touch at 320 pixels. The elapsed-day link check and all 31 Java tests passed.

## 2026-11-30 — Measure how long Java takes to start a stream

- **Java.** Each stream measures elapsed time from the controller accepting the request to the writer task starting. The measurement stays fixed on that connection’s frames and captures time spent waiting for an executor slot. [Diagnostic method](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Local proxy.** The crane’s replacement writer started after 0.4 ms with virtual threads and 9,996.3 ms with both slots occupied in a two-thread platform pool. The same paired check verified that the stork kept its connection and both replays responded to a later seek. [Smoke check](DEPLOYMENT.md#verify-the-deployment)
- **Browser.** Chrome injected a 1.7-second frame delay. The browser recovery time reflected the delay and the Java readout retained the value from the stream. The desktop and 320-pixel checks, frontend build, and all 30 Java tests passed.

## 2026-11-30 — Show which Java writer connection changed

- **Java.** Each event writer captures an attachment number when it takes ownership of a replay. The number increases independently of snapshot sequence and command revision. A late detach from the old writer leaves the replacement in place.
- **Browser.** **Writer connection** changes when the replacement delivers a fresh frame. Chrome verified that it stayed at 1 through an older injected frame, then advanced to 2 while the other bird stayed on 1. Both writer modes passed at desktop and 320 pixels. [Diagnostic method](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** The paired smoke check closes the crane stream while the stork plays, then verifies the paused crane’s new writer and sends a paired seek through both connections. Both writer modes passed through a local proxy. With both slots occupied in a two-thread platform pool, the replacement waited about 10 seconds for a slot, so the paired smoke check now allows 25 seconds for the stream. All 30 Java tests passed. [Deployment checks](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Demonstrate Java stream recovery

- **Browser.** **Reconnect stream** replaces one event connection for the existing Java replay. Its first-frame timing and counters stay with the session. **Fresh frame in** measures the wait for an accepted, newer snapshot. [Diagnostic method](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Chrome injected a 1.7-second delay and an older snapshot into the crane’s reconnect. The older frame left the replay time and recovery status alone. Linus B’s playback frames kept arriving. The crane resumed with the same session ID, revision, and paused time. Reconnecting Linus B also preserved its running clock. The desktop and 320-pixel controls and all 29 Java tests passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Give visitors an Atlas tour

- **Browser.** Three photo cards open Linus B’s Gibraltar fix, a shared stork–osprey map, and the live Java stream diagnostics. The tour uses the atlas’s credited photos and checks the catalogue before showing a stop. [Atlas tour](../README.md#bird-airspace)
- **Comparison.** The stork–osprey stop opens elapsed day 20 at noon, with the coverage panel showing the matching 7,500.8 km distance sample. Comparison links preserve the open panel and select a distance point when it matches the saved time.
- **Development.** A direct tour link could scroll before its heading appeared. The atlas now scrolls and focuses the tour after the catalogue and main archive are ready.
- **Verification.** Chrome checked the live Java counters, exact replay times, keyboard, Back navigation, opening in a new tab, partial catalogues, and the 320-pixel layout. The existing coverage and replay checks passed, along with all 29 Java tests.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Plot the distance inside each shared window

- **Java.** The coverage endpoint can include separation at every whole elapsed hour within each shared window and at both endpoints. Each point records its exact offset and whether either position was estimated. An isolated fix contributes one sample. [Replay API](../README.md#replay-api)
- **Browser.** The within-day trace keeps a separate line for each shared window. Selecting a point or a sample time opens that moment on the map. Linus B and Crane 15015 are 1,258.7 km apart at the noon sample on elapsed day 20.
- **Verification.** Independently checked all 2,710 samples from two bird pairs against the archived fixes. Chrome verified pointer and dropdown selection, the paired seek, link restoration, and 320-pixel touch. All 29 Java tests passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — See when the two tracks have GPS coverage

- **Java.** The coverage endpoint clips each bird’s usable windows to the selected elapsed day and intersects the two lists. It uses the same six-hour rule as replay interpolation and includes isolated fixes. The endpoint returns inclusive offsets in milliseconds. [Replay API](../README.md#replay-api)
- **Browser.** Expanding **GPS coverage on day** loads the three timeline rows. Selecting a shared window opens its exact start on the map and share links preserve that offset. Linus B and Crane 15015 have two shared windows on elapsed day 20, including one that starts at 23:59:42 within the day.
- **Verification.** Independently checked all 142 days across the stork–crane and stork–osprey pairs. Chrome matched the bar geometry to the Java windows and exercised lazy loading, retry, session reuse, share links, and touch at 320 pixels. All 29 Java tests passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Find shared GPS coverage within an elapsed day

- **Java.** **First shared position** advances to the next available observation or interpolated position on each track and finds the earliest time both hold a position at the same elapsed offset. Days without an overlap show a gap. **Start of day** samples the first instant of each day. [Replay API](../README.md#replay-api)
- **Coverage.** Linus B and Crane 15015 have samples for all 62 elapsed days in this mode, compared with 3 start-of-day samples. The first recovered day uses a sample six seconds after day 1 begins. [Stork and crane example](../README.md#bird-airspace)
- **Browser.** Map jumps and share links preserve the exact offset within the day. The shared seek control uses that offset until the visitor selects another day with a slider.
- **Verification.** An independent interval intersection matched the Java samples for the stork and crane in both orders and for Gili and Osprey 68562. Chrome verified exact creation and seek timestamps, links, and touch at 320 pixels. Invalid offsets fell back to the day start. All 28 Java tests and both local paired smoke checks passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Compare separation by elapsed day

- **Java.** The separation endpoint looks up both tracks at each 24-hour offset from their first fixes. It uses the same positions as the replay and returns each clock’s timestamp and position phase. A day with a missing position has a null distance. [Replay API](../README.md#replay-api)
- **Browser.** Pick **Replay separation** to inspect the daily chart. Opening a sample creates paused sessions at its timestamps. With both sessions already active, the chart uses one paired seek. [Chart example](../README.md#bird-airspace)
- **Coverage.** Linus B and Crane 15015 have both positions at 3 of 62 daily checkpoints. Gili and Osprey 68562 have both at 75 of 80. The chart reports these counts and breaks where a distance is unavailable.
- **Verification.** Compared both timestamps, position phases, and distances with an independent calculation from the archived tracks. Chrome verified retry, the single paired seek, link restoration, Back navigation, and touch at 320 pixels. All 27 Java tests passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Measure the gap between replay markers

- **Browser.** The shared map shows the great-circle distance between the two replay positions to the nearest kilometre. A dotted connector joins those positions. The readout labels estimates and clears the number and line during a GPS gap. The two positions can come from different archive dates. [Distance calculation](https://maplibre.org/maplibre-gl-js/docs/API/classes/LngLat/#distanceto)
- **Verification.** An independent calculation matched the 1,374 km displayed for Linus B and Crane 15015 at their first fixes. Chrome matched both connector endpoints to Java’s positions, moved the stork alone to an estimated position, then removed the connector during a GPS gap. The distance returned on the globe after seeking back. The readout also passed at 320 pixels and without WebGL.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Put both replay clocks on one map

- **Browser.** **Show both birds on one map** combines the two route extents and keeps each bird’s controls and Java session in place. Each coloured line shows progress through its own archive. The same view can switch to a globe, fit all routes, or fit just the highlighted UTC segments. [Shared day-20 example](../README.md#bird-airspace)
- **Development.** The first narrow preview put the crane close to the movement legend. Fitting the shared map now reserves space above the routes for that legend on narrow screens.
- **Verification.** At elapsed day 20, Chrome matched both positions to the Java snapshots and counted 57 movement segments across the two UTC dates. Advancing only Linus B moved its marker and highlight while Crane 15015 stayed at the same time. Layout and projection changes retained both session IDs. Reopening a link restored day 20 and the shared map. Browser checks covered both writer modes, 320-pixel touch, and the two-track summary without WebGL. All 26 Java tests and both paired smoke checks passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Plot when a shared command reaches the browser

- **Browser.** The paired diagnostics plot the HTTP response and each updated stream frame against the time the browser sent the shared request. Java returns both clock snapshots together and publishes each bird’s next frame independently. The text readout gives the exact values and reports pending or timed-out streams. [Browser diagnostics](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Chrome delayed the HTTP response by 380 ms and the crane’s frame callback by 1.1 seconds. The plot placed the stork before the response and the crane after it. Marker coordinates matched the readout in both writer modes and at 320 pixels. A withheld frame left an empty lane through timeout. All 26 Java tests and both paired smoke checks passed.
- **Hosting.** Render still reports `no-server` at the demo address. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Check the deployment image on Linux

- **Build.** GitHub Actions builds the Render Dockerfile, including the Java test suite. It starts the image on the port Render supplies and runs the featured crane and paired replay checks with virtual and platform writers. Failed checks print the Java logs. [Replay container workflow](../.github/workflows/replay-container.yml)
- **Startup.** The first Linux build passed all 26 Java tests. Its smoke check connected before Java was listening, and Docker closed the socket. The homepage readiness probe now retries early socket closures within the existing 90-second wait. [First runner log](https://github.com/CristianCalauz/bird-airspace/actions/runs/46475764295)
- **Verification.** The second Linux run built the image, passed all 26 Java tests, and passed the crane and paired replay checks with both writer modes. [Successful workflow run](https://github.com/CristianCalauz/bird-airspace/actions/runs/46476325759)
- **Hosting.** The container check runs on a GitHub runner. The public release still needs an assigned Render service and a smoke check through its HTTPS endpoint. [Deployment guide](DEPLOYMENT.md)

## 2026-11-30 — Compare paired trials inside the atlas

- **Browser.** **Paired command load test** sits under the paired diagnostics. The selector shows either trial or both for each writer configuration. The chart uses the raw run counts at build time and shows delivery to both streams, one stream, or neither. [Recorded trials and method](REPLAY_BENCHMARK.md#paired-command-workload)
- **Verification.** Chrome matched all displayed counts and bar proportions to the six raw runs. The selector preserved both active Java sessions, and a shared seek still updated the live diagnostics above the chart. Keyboard controls, touch at 320 pixels, the existing replay browser checks, and the packaged paired smoke check passed.
- **Build.** The packaged atlas and all 26 Java tests passed. A separate local build used the Docker frontend file layout with the benchmark JSON copied into place. The Vite dev server also loaded the raw JSON import. A container-engine build remains pending.
- **Hosting.** Render still reports `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Measure shared commands under load

- **Workload.** Added `--workload=paired` to run Linus B and Crane 15015 comparisons. Each burst pauses and restarts several pairs using the Java endpoint. The client matches the acknowledged revision against the two live event streams and records their deliveries separately. [Method and reproduction](REPLAY_BENCHMARK.md#paired-command-workload)
- **Results.** Each 64-stream trial acknowledged 288 shared commands with a 0 ms maximum gap between the Java clocks. Virtual threads and 64 platform writers delivered all 288 updates to both streams. The 32-writer pool delivered to both for 136 and 144 commands in its two trials. [Raw trial data](../bench/results/paired-replay-2026-11-30.json)
- **Verification.** The original, mixed, and all-species workloads passed short regression runs. The first virtual JVM also ran those checks, so it was used as a pilot and replaced by a fresh trial with the same paired warm-up as the other five. The reported trials had zero command, stream, and cleanup errors. Paired runs without timed commands and with slow readers passed, as did the packaged smoke check.
- **Hosting.** Render still returned `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Measure shared command delivery by stream

- **Browser.** Paired diagnostics show when each stream first delivers a frame containing the shared command’s revision or a later revision. Each measurement starts at the shared action and follows one session ID. Early frames are kept until the HTTP response identifies the target revision. [Measurement definitions](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Chrome delayed the HTTP response by 380 ms and the crane’s event callback by 1.1 seconds. It confirmed one delivery before the response and the other afterward, accepted a later revision, and showed the 15-second timeout for a withheld stream. The displayed times from this exercise include the injected delays. Both writer modes, touch at 320 pixels, all 26 Java tests, and the packaged paired smoke checks passed.
- **Hosting.** Render still reports `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Show the result of a shared command

- **Browser.** Paired diagnostics show the last shared action, the difference in elapsed replay time between the two Java snapshots, and the time the browser took to receive and decode the response. The readout belongs to the two session IDs in that request. [Measurement definitions](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Chrome showed `0 ms` after a shared seek and `1 d` after advancing one bird and pausing both. A delayed response increased the round-trip reading. A failed command and replacing a bird both cleared the readout. Verified the controls at 320 pixels and with both Java writer modes. All 26 Java tests, the existing paired replay regressions, and the packaged smoke checks passed.
- **Hosting.** The Render hostname still returns `no-server`. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Coordinate both replay clocks in Java

- **Java.** The paired endpoint locks both sessions in UUID order and samples the monotonic clock once. A closed or missing session rejects the request before either replay changes. Each session sends its own updated frames. [Replay API](../README.md#replay-api)
- **Browser.** The shared controls send one request for each seek, start, or pause. Per-bird commands already in progress finish before another paired action is available. The interface reports a failed shared request and lets the visitor retry.
- **Verification.** All 26 Java tests passed, including 200 paired updates from virtual threads that used opposite target orders. Chrome observed one request per shared action, equal elapsed playback, rejection of missing targets, and successful retry after an injected failure. Independent controls and touch at 320 pixels passed. The packaged paired smoke check passed with virtual and platform writers.
- **Hosting.** Render still returns `no-server` at the expected hostname. The paired smoke check now verifies that a shared seek reaches both event streams. [Deployment guide](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Share the selected elapsed day

- **Browser and Java.** **Share comparison** saves the shared slider’s day. A direct link passes each bird’s own first-fix timestamp plus the saved elapsed days into the Java session creation request. Back can seek existing sessions to the saved day. A paired link without a day starts at the first fixes. [Day 20 example](../README.md#bird-airspace)
- **Development.** Rapidly returning from a featured journey could replace the main map before its style loaded. The previous map’s readiness could trigger a projection update on the new map. The projection effect now checks that the active map instance has finished loading.
- **Verification.** Chrome matched both day-20 creation timestamps, opened older links at day zero, and clamped a day beyond the common range to day 61. It restored the saved day after eight rapid Back cycles with a slowed renderer and without replacing the paired sessions. Desktop and 320-pixel browser checks, all 23 Java tests, and packaged smoke checks with virtual and platform writers passed.
- **Hosting.** Render still returns `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Daily movement in both replay maps

- **Browser.** **Highlight daily movement** applies to both maps, and each map uses its own UTC replay date. **Seek both** compares the routes at the same elapsed day. Each map can fit its highlighted route or switch projection independently.
- **Sharing.** Comparison links can open with highlights and Java diagnostics enabled together. Both clocks start paused at their first fixes. [Highlighted comparison](../README.md#bird-airspace)
- **Verification.** A shared seek to elapsed day 20 highlighted 36 segments for Linus B on 19 August 2018 and 21 for Crane 15015 on 21 September 2016. Chrome matched both maps’ geometry, moved only the stork to the next day, and toggled the layer while the same Java sessions stayed open. Verified virtual and platform writers, copied links, and touch at 320 pixels. The paired smoke check passed in both writer modes, along with all 23 Java tests and the existing map and replay regressions.
- **Hosting.** Render still reports `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Daily movement on the replay map

- **Browser.** **Show day on map** pauses at the first contributing fix and highlights the segments used in the daily movement chart. The layer follows the selected bird and UTC date. **Fit highlighted route** leaves space below the layer controls on narrow screens, and **Share journey** preserves the layer. [Crane replay example](../README.md#journey-links)
- **Verification.** Matched the first contributing fix, segment count, and covered duration for all 1,683 Java samples plus seven days without segments. Chrome verified the fitted endpoints, switch to globe, scrubbing on the same Java session, shared links, and touch at 320 pixels. All 23 Java tests, the existing map regressions, and the packaged paired smoke check passed. [Sampling method](../data/README.md#daily-movement)
- **Hosting.** Render still returns `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Daily movement across the migration archives

- **Java.** Added a daily movement profile that sums great-circle distances for adjacent fixes on the same UTC date and within the archive’s six-hour threshold. Each result carries its first contributing fix, segment count, and the hours covered by those segments. [Sampling method](../data/README.md#daily-movement)
- **Browser.** **Daily movement** adds a shareable chart with calendar and elapsed alignment. Each bird’s sample list shows distance and coverage for the day and can open the contributing fix in the replay. [Example comparison](../README.md#journey-links)
- **Verification.** Recalculated the distances from the 48,176 archived GPS fixes using three-dimensional unit vectors. Matched all 1,683 daily values, 46,465 contributing segments, and five day gaps across 25 birds. Chrome checked both alignments, link copying, retry, missing samples, exact fix navigation, and the 320-pixel layout. All 23 Java tests, the comparison regressions, and the packaged paired smoke check passed.
- **Hosting.** The assigned public URL is still pending. Render returned `no-server` at the expected hostname. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Java replay demo at the top of the atlas

- **Browser.** **Try the Java replay demo** opens Linus B and Crane 15015 at their first fixes with diagnostics visible. The prompt above the pair asks visitors to play one bird and watch its counter while the other stays paused. The link uses the same URL format as **Share comparison** and the paired deployment check. [Local demo](../README.md#bird-airspace)
- **Verification.** Chrome opened the demo by keyboard, touch at 320 pixels, and in a new tab. Back returned to the atlas, and the link reopened the demo after the pair was collapsed. The initial counters were zero and only the playing bird’s count advanced. The link stayed hidden when the crane archive was absent. The existing replay links and diagnostics checks, all 21 Java tests, and the packaged paired smoke check passed.
- **Next step.** The Render hostname still reports `no-server`. Apply the Blueprint in a connected workspace and run the paired check on the assigned HTTPS URL. [Deployment guide](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Paired demo deployment check

- **Launch check.** Added `--paired` to the smoke script. It requests the shared demo page, verifies the browser assets, and checks two live Java streams at the first GPS fixes for Linus B and Crane 15015. The stork must advance while the crane sends a later heartbeat at the same time and revision. The script removes both sessions and prints the demo URL. [Launch commands](DEPLOYMENT.md#verify-the-deployment)
- **Verification.** Ran the packaged app through a streaming proxy with virtual writers and with two platform writers. The proxy observed both streams connected when playback began. Retried past two startup responses and confirmed that a writer mismatch and a failed second session creation leave no sessions behind. The original stork and featured-crane checks still pass.
- **Next step.** Render still returns HTTP 404 with `x-render-routing: no-server`. Apply the Blueprint in a connected Render workspace, then run the paired check and open its printed link on the public HTTPS address. [Render setup](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Shareable paired stream demo

- **Browser.** **Share comparison** keeps the selected birds, chart, alignment, and paired view. Opening a paired link starts two fresh Java sessions paused at their first fixes. The diagnostics view opens with each writer and its counters visible. [Try the local demo](../README.md#bird-airspace)
- **Development.** Rapid Back navigation could race with the disclosure’s queued toggle event. The paired view now follows the comparison selection, and the summary updates it directly when activated. The comparison restores the link after the browser processes the history event.
- **Verification.** Passed all 21 Java tests, the packaged smoke check, and the Chrome regression suite. Copied and reopened all three view links, verified both sessions’ first fixes, restored the focused diagnostics view with Back, and checked invalid links and a 320-pixel viewport.
- **Next step.** Render still reports `no-server` for the expected hostname. Deploy the Blueprint from a connected Render workspace and verify the two-stream link on the assigned HTTPS URL. [Deployment guide](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Live diagnostics for paired replays

- **Browser.** **Show Java stream diagnostics** reveals the writer, first-frame time, playback frames, and reconnect count under each map. The playback count comes from decoded event frames with playback running. The main replay still shows its total frame count and the recorded benchmark. [Live metric definitions](REPLAY_BENCHMARK.md#browser-diagnostics)
- **Verification.** Chrome played one bird while the other stayed paused, closed and reopened diagnostics on the same sessions, and forced a reconnect on the crane stream. Replacing the crane with an osprey reset only that pane’s counters. Verified virtual and platform writers on desktop and at 320 pixels. All 21 Java tests and the packaged smoke check passed.
- **Next step.** Verify the paired demo through the assigned HTTPS address after connecting a Render workspace. [Deployment guide](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Portfolio launch check

- **Browser entry.** Updated the page title and description for the three-species atlas. The smoke check follows the JavaScript entry from the served HTML and verifies its media type before creating a replay.
- **Featured replay.** The `--crane` preset starts Crane 15015 at the first retained fix in Spain and checks the stream’s bird scope, exact coordinates, and 1,222 m altitude. The optional `--writer` flag checks the writer reported by Java. [Launch commands](DEPLOYMENT.md#verify-the-deployment)
- **Verification.** Rebuilt the jar and Linux amd64 image and passed all 21 Java tests. The crane preset passed with the image’s application files on local Java through the proxy and with the platform-writer jar. Tests caught a broken JavaScript response and a mismatched writer. Chrome opened and copied the featured link and restored the paused fix at desktop and 320-pixel widths.
- **Next step.** Render still reports `no-server` for the expected hostname. Apply the Blueprint from a connected Render workspace and run the launch command on the assigned URL. [Render setup](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Deployment stream verification

- **Package.** All three Dockerfile base image tags resolved for Linux amd64. Jib built a Linux amd64 image with the non-root application user. All 11 CSVs and 93 browser files in the image matched the build inputs. [Container commands](../README.md#run-in-a-container)
- **Replay check.** The smoke script now verifies a seek, a fresh frame after reconnecting to the same replay, the next paused heartbeat, and cleanup. It passed with the image’s application files on local Java at `PORT=10000` behind a streaming proxy, and with platform writers in the executable jar. Chrome verified the virtual writer through the proxy at desktop and phone widths. All 21 Java tests passed.
- **Hosting.** Render returned HTTP 404 with `x-render-routing: no-server` for the expected hostname. The smoke script now reports that response explicitly, and a local test verified that it stops before creating a replay. [Deployment guide](DEPLOYMENT.md#verify-the-deployment)
- **Next step.** Apply the Blueprint in the connected Render workspace and run the smoke check on the assigned HTTPS URL. [Render setup](DEPLOYMENT.md#deploy-on-render)

## 2026-11-30 — Replay benchmark across all three species

- **Workload.** Added a whole-cohort crane replay and a Crane 15015 replay. Each timed trial offered eight viewers to each of eight profiles. Seeks were balanced across profiles and rotated through four positions per viewer. The load client checked the bird IDs in each viewer’s first frame. [Workload and reproduction](REPLAY_BENCHMARK.md#all-species-replay-results)
- **Results.** Virtual writers and 64 platform writers served all 64 viewers in both trials. The 32-writer pool served 32, including seven of 16 crane viewers. Every trial completed 256 command pairs, 32 per profile. Normal-reader update p95 was 0–1 ms at the timer’s resolution. [Raw trial data](../bench/results/all-species-replay-2026-11-30.json)
- **Browser.** Added an archive selector to **Java replay diagnostics**. It shows the two trials’ playback coverage for western storks, eastern storks, ospreys, or cranes. The live metrics continue to show the writer for the open replay.
- **Verification.** Chrome matched every archive’s displayed counts to the trial data and identified the live writer in both modes at desktop and 320-pixel widths. All 21 Java tests and the packaged smoke check passed. Short runs verified the original, mixed, and all-species load commands.
- **Next step.** Verify server-sent events through the public host once the atlas is deployed. [Deployment smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — Daily winds along the osprey migration

- **Archive.** Bundled 38,088 NOAA vectors at 850 hPa across 92 days. The grid covers the nearest model point for all 6,331 osprey fixes, from Germany to West Africa. The first request returned HTTP 429. A later export and an independent regeneration produced matching hashes. [Grid bounds and regeneration](../data/README.md#historical-wind)
- **Java and browser.** Java loads the fourth seasonal grid into the same UTC date index. Visitors can overlay wind on the osprey replay and compare either wind speed or the along-track component across species. [Osprey and crane comparison](../README.md#journey-links)
- **Verification.** Matched 368 daily route readings, 94 along-track samples, and 142 daily readings at 30 possible osprey stopovers. Chrome checked the Morocco replay on two dates in the same session, the osprey–crane chart, the jump to an exact osprey fix, and the 320-pixel layout. All 21 Java tests and the packaged smoke check passed.
- **Next step.** Include cranes in the sustained Java replay benchmark so the workload covers all three species. [Benchmark method](REPLAY_BENCHMARK.md#reproduce-the-workload)

## 2026-11-30 — Headwinds and tailwinds along recorded tracks

- **Sampling.** Compared minimum displacements of 5, 10, and 20 km. They yielded 722, 453, and 187 daily samples. We chose 10 km to filter short moves while retaining coverage. Both fixes must be on the same UTC day and within six hours. [Wind projection method](../data/README.md#wind-along-track)
- **Java and browser.** Java calculates the initial great-circle bearing and projects the NOAA vector onto it. The comparison chart plots tailwinds above zero and headwinds below it. Opening a sample jumps to the segment’s first recorded fix. [Example comparison](../README.md#journey-links)
- **Verification.** An independent calculation using 3D spherical vectors matched all 453 values, their segment endpoints, and 114 chart breaks across the atlas. All 21 Java tests and the packaged smoke check passed. Chrome checked shared links, error recovery, both time alignments, mixed and empty coverage, exact replay navigation, and the 320-pixel layout.
- **Next step.** Audit the 2011 NOAA wind coverage for the osprey migration to extend the same comparison to all three species. [Historical wind method](../data/README.md#historical-wind)

## 2026-11-30 — Daily winds along the crane migration

- **Archive.** Bundled 19,019 NOAA wind vectors at 850 hPa across 91 UTC days. The 2.5° grid covers the nearest model point for every retained crane fix. Two downloads produced identical exports. [Grid bounds and regeneration](../data/README.md#historical-wind)
- **Java and browser.** Java loads the autumn 2016 grid alongside the existing stork grids. Visitors can open the daily field on the crane replay or compare Crane 15015 with Linus B by days since the first fix. [Example comparison](../README.md#journey-links)
- **Verification.** Matched all 224 crane route samples and 30 daily readings across seven possible stopovers to the archived vectors. Chrome verified the wind overlay on 29 and 30 November, reuse of the replay session, the shared comparison, and the touch stopover chart at 320 pixels. All 20 Java tests and the packaged smoke check passed.
- **Next step.** Evaluate how to compare the regional wind direction with the recorded direction of travel on suitable segments. [Current sampling method](../data/README.md#compare-journeys)

## 2026-11-30 — Finer terrain along the migration routes

- **Map.** The map, globe, and paired replays use the same relief source. At closer zooms it serves 64 tiles made from Natural Earth’s 1:10m raster. They add 2.57 MiB. The zoom-4 experiment added another 9.1 MiB, so the release tops out at zoom 3. [Source and regeneration](../data/README.md#map-and-photograph)
- **Mobile measurement.** Opened Linus B at the Gibraltar fix in three cold Chrome contexts per build, with a 320 × 745 viewport, device pixel ratio 2, and software WebGL. Relief bodies totaled 132 KiB on v1.21 and 260 KiB on v1.22. One tap on **Zoom in** reused the loaded tiles. Across 72 animation-frame intervals around each tap, medians were 16.7 ms and p95 ranged from 33.3 to 33.4 ms in both builds.
- **Verification.** All 21 overview hashes and both regenerations of the 64 detail tiles matched. Chrome showed finer relief in the Pyrenees and Ethiopian Highlands and completed a replay seek with detail requests blocked. The Chrome regression suite, all 20 Java tests, and the packaged smoke check passed.
- **Next step.** Audit the NOAA wind archive for the autumn 2016 crane routes and check what dates and grid cells are available for comparison. [Historical wind method](../data/README.md#historical-wind)

## 2026-11-30 — Crane altitude and vertical references

- **Archive.** Added 5,094 mean-sea-level heights. Nine fixes used only three GPS satellites, and one had HDOP above the study's cutoff. Their altitude fields are blank. All 5,104 horizontal fixes match the previous export. Two regenerations matched byte for byte, and an independent check matched every retained height and omission to the source. [Altitude screening and provenance](../data/README.md#gps-altitude)
- **Java and browser.** Java includes the vertical reference in the catalogue and streams altitude when the replay's latest fix has a reading. The charts label each bird's reference. The crane and osprey comparison can jump directly to either recorded peak. [Example comparison](../README.md#journey-links)
- **Verification.** Checked each crane's profile, peak and gap flags. The packaged app streamed the featured 1,222 m reading through a virtual-thread writer. Chrome verified a screened-out altitude, a −182 m reading, the peak seek, the paired replay and the 320-pixel layout. All 20 Java tests and the packaged smoke check passed.
- **Next step.** Evaluate a higher-detail relief layer for the current flyways, measuring its asset size and mobile rendering cost. [Graphics roadmap](ROADMAP.md#planned-expansions)

## 2026-11-30 — Common cranes from Lithuania

- **Archive.** Added 5,104 fixes for three common cranes in autumn 2016. Two records reach Spain and one ends in Germany. The atlas now covers 25 birds and 48,176 fixes across four study seasons. Two exports matched byte for byte, and an independent pass matched every retained fix to the published CSV. [Study, licence, and exporter](../data/README.md#common-cranes)
- **Java and browser.** The crane group uses the existing virtual-thread import and independent replay clocks. The browser adds Baltic map labels, a credited species photo, and a featured link to Crane 15015’s first retained fix in Spain. [Example links](../README.md#journey-links)
- **Verification.** Checked all three track endpoints, 190 journey gaps, and 160 overlap cells. Chrome verified the featured fix, a shared day-one seek across a crane and a stork, and the 320-pixel bird drawer. All 20 Java tests and the packaged smoke check passed.
- **Next step.** Evaluate the archived crane altitude readings and GPS quality fields before adding a crane altitude series. [GPS altitude notes](../data/README.md#gps-altitude)

## 2026-11-30 — Compare GPS altitude

- **Java.** Added a profile endpoint for recorded GPS altitude. Missing altitudes and intervals over six hours break the series. Tied peaks resolve to the earliest recorded fix.
- **Browser.** The GPS altitude chart overlays two birds on one scale and supports both time alignments, share links, and peak-to-map navigation. Comparisons with a stork show the available osprey readings. [Example comparison](../README.md#journey-links)
- **Verification.** Matched 6,312 readings and 242 gap markers to the archived fixes. Chrome checked both traces, the 1,842 m peak seek, a recoverable load error, shared links, empty coverage, and the 320-pixel layout. All 20 Java tests and the packaged smoke check passed.
- **Next step.** Evaluate an open common-crane archive for a third species. [Planned expansions](ROADMAP.md#planned-expansions)

## 2026-11-30 — Sustained mixed-replay benchmark

- **Workload.** Added six replay profiles covering whole-cohort and individual stork and osprey streams. Each trial ran 64 readers for 30 seconds with recurring seeks. Ran each writer configuration twice after the same warm-up and verified the writer from the streamed frames.
- **Results.** Virtual writers and the 64-thread platform pool both served all 64 viewers in the final quarter. The 32-thread pool served 32. All 256 command pairs completed in every trial. Normal readers saw update p95 of 0–1 ms at the timer’s resolution. [Method and per-trial measurements](REPLAY_BENCHMARK.md#mixed-replay-results)
- **Portfolio.** Updated the browser diagnostics chart to show all three results alongside the current replay’s live writer type and connection statistics.
- **Verification.** All 19 Java tests and the packaged smoke check passed. Chrome confirmed the live writer in both modes, a forced reconnect, the three benchmark rows, and the 320-pixel layout. The original benchmark default also passed a short run with seeks.
- **Next step.** Measure the same workload through the public host after the Java deployment is available. [Deployment smoke check](DEPLOYMENT.md#verify-the-deployment)

## 2026-11-30 — GPS altitude during replay

- **Archive and Java.** Added 6,312 reported osprey altitudes, including 33 zeros. All 6,331 times and horizontal positions matched the previous export. Java includes altitude on recorded fixes and carries the most recent fix in its replay snapshots. [Data and vertical reference](../data/README.md#gps-altitude)
- **Browser.** The altitude chart uses a cursor driven by the replay clock and shows separate line sections across missing readings and GPS gaps. **Go to peak** seeks and pauses at the highest recorded reading in the selected map’s own session.
- **Verification.** A virtual-thread event stream carried the 1,550 m Morocco reading. Chrome checked all 99 line sections for Osprey 52029, its 1,842 m peak seek, a zero reading, missing values, a GPS gap, the paired clock, and the 320-pixel layout. All 19 Java tests and the packaged smoke check passed.
- **Next step.** Measure mixed-cohort replay latency under sustained load. [Current Java replay benchmark](REPLAY_BENCHMARK.md)

## 2026-11-30 — Ospreys and comparisons between species

- **Archive.** Added four osprey tracks and 6,331 GPS fixes from autumn 2011. Two runs of the exporter matched byte for byte. The atlas now covers 22 birds and 43,072 fixes across three study seasons. [Study, date window, and exporter](../data/README.md#ospreys)
- **Java and frontend.** Java imports the osprey group on its own virtual thread and returns species and region in the catalogue. The browser uses that data for the bird inspector, map labels, and comparison choices. Ospreys use the same coverage, distance, and replay endpoints as storks. Available stork wind readings remain visible in a pair that includes an osprey.
- **Verification.** Matched every osprey fix and all 405 overlap cells to the CSV. Chrome opened the exact Morocco fix, sought a stork and an osprey to day one on separate Java clocks, and verified the 320-pixel bird drawer. All 18 Java tests and the packaged smoke check passed.
- **Next step.** Review the published altitude field and its reference before adding an altitude view. [Graphics roadmap](ROADMAP.md#planned-expansions)

## 2026-11-30 — Shaded relief for both flyways

- **Map.** Added Natural Earth relief behind the borders, route highlights, and analytic layers. The subdued shading carries through to the globe and the side-by-side maps. The original vector map appears while the raster loads.
- **Data.** Reprojected the source raster to Web Mercator and bundled 21 WebP tiles totaling 915 KiB. The Java package serves the imagery from the same origin as the replay. An independent regeneration matched every tile’s SHA-256 hash. [Source and conversion](../data/README.md#map-and-photograph)
- **Verification.** Chrome confirmed visible shading on the western and eastern routes and the globe, verified the 320-pixel layout, and sought the replay with every relief request blocked. The smoke check and all 18 Java tests passed.
- **Next step.** Check the reuse terms and GPS coverage of candidate crane or osprey studies. [Planned expansions](ROADMAP.md#planned-expansions)

## 2026-11-30 — Route progress on the map

- **Map.** The selected route is solid up to the replay position and dashed for the rest of the archive. Other tracks remain visible at lower contrast. The same style follows each Java clock on the main map, globe, and side-by-side replays.
- **Rendering.** MapLibre keeps the completed sections in its static route source. A position update replaces up to 129 coordinates in the active section. Sections share their endpoints within a continuous path and keep the existing breaks between GPS segments.
- **Comparison links.** Shared links wait for the chart and summary layout before scrolling to the comparison heading. Delayed wind responses exposed an early scroll that stopped short of the heading.
- **Verification.** Chrome matched the line tip to Java’s estimated position at Gibraltar, confirmed the halt at Redrunner’s GPS gap, and checked rewind, bird selection, both projections, both comparison maps, and a 320-pixel legend. All 18 Java tests and the packaged smoke check passed.
- **Next step.** Evaluate a local shaded-relief basemap for both flyways. [Graphics roadmap](ROADMAP.md#planned-expansions)

## 2026-11-30 — Shareable comparisons

- **Comparison.** **Share comparison** copies the current bird pair, chart, and time alignment. The link opens and focuses **Compare journeys** after the main replay layout loads. Both birds must exist in the archive catalogue before the browser requests their profiles.
- **Verification.** Chrome copied and reopened the Linus B and Gili wind comparison, restored it with Back after opening an individual journey, and fell back to the default pair for invalid bird IDs. Keyboard access and clipboard text selection at 320 pixels passed. All 18 Java tests and the packaged smoke check passed.
- **Next step.** Run the same link check on the public Java deployment when it is available. [Comparison example](../README.md#journey-links)

## 2026-11-30 — Shared elapsed-day controls

- **Java.** A play command can carry a UTC start timestamp. The session bounds the timestamp to the track window and starts its clock there. An explicit start at the final fix leaves the replay paused.
- **Comparison.** The shared slider covers the common whole-day span. **Seek both** and **Play both** submit a timestamp relative to each bird's first fix. **Pause both** pauses the two sessions at their current positions. Each pane displays its own elapsed day and calendar date.
- **Verification.** Day 3 resolved to 2 August 2018 for Linus B and 9 February 2016 for Gili. Chrome verified both Java responses, individual controls after a shared command, session retention after changing one bird, and the 320-pixel layout. Eighteen Java tests and the packaged smoke check passed.

## 2026-11-30 — Side-by-side replay

- **Java.** An optional `birdId` scopes a replay session to one track. Java uses the bird's first and last fixes as its clock bounds, and each event carries that bird's position.
- **Comparison.** Two maps open on demand beneath the journey charts. Each starts paused at its first fix and has its own projection, playback, and timeline. Changing one bird replaces its session. Closing the panel releases both sessions.
- **Verification.** Seventeen Java tests and the packaged smoke check passed. Chrome verified independent clocks and concurrent playback across seasons, replacement and cleanup, both projections, and stacked maps at 320 pixels.

## 2026-11-30 — Wind speed along journeys

- **Java.** Added a wind profile for each bird. It samples the model grid at the first retained GPS fix of each UTC day and marks breaks when dates lack a match. [Sampling method](../data/README.md#compare-journeys)
- **Comparison.** The chart can show distance or regional wind speed in either time alignment. Wind profiles load when selected. The summary cards show the mean across sampled days and let visitors inspect individual values.
- **Verification.** Independent lookups matched all 1,095 profile points across 18 birds. A Java test verified daily selection and breaks for both missing fixes and missing model values. Sixteen Java tests and the packaged smoke check passed. Chrome verified both axes, retry, and the 320-pixel layout.

## 2026-11-30 — Daily winds during a stopover

- **Java.** Added a daily wind endpoint keyed by the first fix of an archived stopover. It samples one grid point across the stay, derives the date span in UTC, and preserves dates with missing model data. [Sampling method](../data/README.md#compare-journeys)
- **Comparison.** **Wind during stay** opens a chart with one bar, speed, and compass direction per available day. The browser requests it on demand and reuses a loaded series when the panel reopens.
- **Verification.** All 105 daily readings for the 48 stopovers matched the bundled grids. Fifteen Java tests and the packaged smoke check passed. Chrome verified lazy loading, recovery from an HTTP error, keyboard and touch access, and the 320-pixel layout.

## 2026-11-30 — Winds on both flyways

- **Archive.** Added 96 daily NOAA fields for spring 2016. The two bundled archives contain 57,250 vectors at 850 hPa, and both exports reproduced byte for byte. [Coverage and reproduction](../data/README.md#historical-wind)
- **Java.** The wind index reads both files and serves each field by UTC date. The same index supplies speeds and directions for all 48 possible stopovers across the two seasons.
- **Browser.** Wind stays selected when a visitor opens a journey in another season. The full-route view draws a 5° subset with larger arrows. Zooming in shows the 2.5° grid.
- **Verification.** The API matched all 158 daily fields and every stopover sample. Chrome verified the two arrow densities, seasonal transitions, and the 320-pixel layout. Fourteen Java tests and the packaged smoke check passed.

## 2026-11-30 — Spring migration on the eastern flyway

- **Archive.** Added 8,492 retained GPS fixes for Gili, HH596, and Mina from the CC0 eastern flyway study. The export reproduced byte for byte from the published GPS file. The atlas now contains 36,741 fixes from 18 storks. [Study, selection, and reproduction](../data/README.md#spring-2016)
- **Java.** The spring group loads as a fifth parallel import. The catalogue supplies season metadata and each season has its own overlap grid. The default grid continues to use the four autumn groups.
- **Browser.** Added season headings in the track selector and a worldwide map for the longer corridor. Cross-season comparisons default to days since each bird's first fix and show the year when aligned by calendar date. The 2018 season supplies the historical wind layer.
- **Verification.** Thirteen Java tests and the packaged smoke check passed. Chrome verified both projections, season-specific overlap, Gili's exact first fix, journey comparisons across years, and the 320-pixel layout.

## 2026-11-30 — Java replay diagnostics

- **Streaming.** The running writer now identifies its thread type on each SSE frame. The browser measures first-frame time on its own clock and counts frames and reconnects for the current replay.
- **Verification.** Chrome identified both writer modes and preserved the counters after reconnecting to the same session. The diagnostics fit at 320 pixels. Twelve Java tests and the packaged-app smoke check passed.
- **Benchmark.** Repeated the 64-viewer loopback run against the diagnostics build. Virtual threads sent frames to all 64 viewers within eight seconds, and the fixed 32-thread platform pool sent frames to 32 viewers. The browser shows both results alongside its live diagnostics. [Measurements and workload](REPLAY_BENCHMARK.md)

## 2026-11-30 — Wind at stopovers

- **Analysis.** Java matches each possible stopover's first GPS fix to the daily wind vector at its nearest grid coordinate. The journey response includes the sampled point, speed, and direction with the existing distance and stopover results. [Sampling method](../data/README.md#compare-journeys)
- **Comparison.** The expanded stopover list shows wind speed, compass direction, pressure level, and grid spacing. **Show on map** still opens the first recorded fix. With Wind enabled, the map shows the same UTC day's field.
- **Verification.** An independent lookup checked all 36 stopover samples against the bundled grid. A Java test covered the UTC midnight boundary, a calm sample, and dates and locations outside the available data. Twelve Java tests passed. Chrome verified the comparison and map jump at desktop and 320-pixel widths.

## 2026-11-30 — Historical wind

- **Data.** Exported 62 days of NOAA NCEP/NCAR Reanalysis 1 daily winds at 850 hPa on a 2.5° grid. The subset covers the archived migration corridor and reproduced byte for byte. [Source, scale, and reproduction](../data/README.md#historical-wind)
- **Replay.** Java indexes the bundled fields by UTC date and serves them through `/api/wind`. The browser requests the field when Wind is enabled and the replay date changes. It cancels requests superseded by a seek. The arrows follow the selected projection and use colour to show speed.
- **Verification.** The API matched all 8,866 bundled vectors. Chrome checked rendering, delayed requests during rapid seeks, switching between Map and Globe, the 320-pixel layout, and replay continuity. Eleven Java tests and the packaged-app smoke check passed.

## 2026-11-30 — Track overlap

- **Method.** Added an optional overlay for the number of distinct tagged birds with a fix in each half-degree cell. A bird contributes once per cell across the season, so repeated fixes at a stopover do not increase the count. Java builds the immutable grid once after startup imports. [Method and limitations](../data/README.md#track-overlap)
- **Graphics.** The grid renders under the route lines and GPS markers in Map and Globe. The browser requests it on demand and retains it when changing track groups within the same visit.
- **Verification.** A separate count from the archive CSVs matched all 161 occupied cells. Chrome verified the painted overlay, keyboard and touch controls, request failure and retry, and an uninterrupted replay session while toggling the layer. Nine Java tests and the packaged-app smoke check passed.

## 2026-11-30 — Complete the 2018 sample

- **Coverage.** Added Louis, Muffine, Sara, and Sierit to Northern Spain, and Linus A, Wendelin, and Zozu to Iberia and beyond. This group includes Wendelin's route into Morocco. The atlas now shows 15 white storks and 28,249 retained fixes. [Groups, source, and reproduction instructions](../data/README.md)
- **Java.** The packaged service imported all four CSVs on separate virtual threads. Startup reported zero invalid rows or duplicate timestamps. The browser still requests at most four tracks for the active group, and the comparison can load any two birds.
- **Verification.** All four CSVs regenerated byte for byte, and the API returned all 15 complete tracks. Chrome restored Wendelin's final GPS fix from a link, compared him with Muffine, and opened a stopover in the correct group. A phone check exposed horizontal scrolling at 320 pixels. Allowing the replay date to wrap fixed the layout. Eight Java tests and the packaged-app smoke check passed.

## 2026-11-30 — Globe view

- **Release status.** The v1.0 source was published at `3613552`. The expected Render address returned HTTP 404 and deployment still requires a connected hosting account. [GitHub repository](https://github.com/CristianCalauz/bird-airspace) · [Deployment guide](DEPLOYMENT.md)
- **Graphics.** Added a globe with a global graticule and bundled 1:110m Natural Earth country boundaries. The 213 kB world asset loads when the globe is selected. The detailed corridor opens by default. Both projections use the same route and fix layers, and the browser keeps the projection choice across track groups during the visit. [Basemap generation](../data/README.md#map-and-photograph)
- **Verification.** The original corridor regenerated byte for byte. Chrome switched projections with the keyboard and touchscreen, fit the routes while on the globe, and sought to a new date without recreating the Java replay session. Checks covered both cohorts, desktop and 320-pixel layouts, the existing WebGL fallback, and replay behavior. Eight Java tests and the packaged-jar smoke check passed.

## 2026-11-30 — Public release preparation

- **Hosting configuration.** Created a Blueprint for one free Render Docker service, with a health check that loads the migration catalogue. The Blueprint passed Render's published schema. [Deployment guide](DEPLOYMENT.md#deploy-on-render)
- **Cold-start smoke check.** The check now waits for the atlas home page before opening the event stream. It passed through a simulated startup page and a `503` while exercising the application layers extracted from the release image using the local JDK. The check also verified the `PORT` setting and ordered replay frames.
- **Source.** Confirmed that the GitHub destination was empty. The release commit includes the application, benchmark, data credits, and the Blueprint. The CSV files use LF line endings to preserve their published checksums across checkouts.
- **Remaining release steps.** Publish the source to GitHub, connect the Render service, and run the smoke check against the resulting HTTPS URL.

## 2026-11-30 — Atlas release candidate

- **Journeys.** Added three links grounded in archived data. They show Linus B at the Strait of Gibraltar, Hansi's southernmost fix in the archive, and a gap of more than 34 hours between Redrunner's retained fixes. Visitors can share any selected bird and time. The URL uses archive identifiers and a UTC timestamp so it can be opened in a fresh session.
- **Accessibility.** Added a phone drawer, a keyboard-accessible link that skips to the replay, daily updates for reduced-motion playback, and a text track summary when WebGL is unavailable.
- **Debugging.** An early cross-group test briefly displayed “Before first fix” at a known position while the server session connected. The atlas now previews the correct archived position at the link time and uses server snapshots once they arrive.
- **Verification.** Eight Java tests passed. Chrome covered exact URL restoration, clipboard copying, Back navigation, the 320-pixel drawer and focus return, daily playback steps, and the WebGL-free summary. The packaged jar also passed the deployment smoke script, and the Linux image archive was rebuilt and inspected.
- **Delivery.** The build is ready for a JVM-capable host. Public deployment and a smoke test of the hosted URL are pending. [Deployment guide](DEPLOYMENT.md)

## 2026-11-30 — Java-owned replay sessions

- **Replay.** Java now runs a separate clock per browser tab and sends timestamped position snapshots over server-sent events. The browser sends playback commands through HTTP, previews seeks, and orders acknowledgements and frames by sequence number.
- **Debugging.** A raw stream client timed out when opening a paused replay. A JVM thread dump showed both writers had returned from the write and were waiting for the next snapshot. Flushing the servlet response made the initial frame visible to the client immediately. The reconnect test then confirmed that a new stream starts at the latest seek position.
- **Verification.** Eight Java tests passed. The local checks exercised two independent browser sessions, ordered commands and snapshots, gaps, reconnect, session cleanup, and the original migration and comparison flows. A stalled-writer unit test confirmed that after several seeks the writer samples the latest state.
- **Benchmark.** At 64 simultaneous viewers, virtual threads delivered frames to 64 viewers and the fixed 32-thread pool to 32 in the eight-second window. Both served all 16 viewers in the smaller run. Recorded p95 latencies, peak working set, and JDK Flight Recorder traces. [Measurements and reproduction commands](REPLAY_BENCHMARK.md)
- **Delivery.** Rebuilt the runnable jar and Linux image archive. The public URL still requires a connected JVM-capable host. The next atlas work is shareable journey links and polished mobile navigation.

## 2026-11-30 — Migration explorer and container image

- **Data.** Added Angela, Europa, Redrunner, and Wendelina from the same archived 2018 season. The eight birds now have 15,503 retained fixes. Redrunner's sparser record makes the treatment of missing positions visible in comparisons. [Data and reproduction instructions](../data/README.md)
- **Java.** Added a virtual thread per input file during startup, an immutable track index keyed by group, and a journey endpoint. Java calculates cumulative great-circle distance and possible stopovers, breaking both calculations at long gaps.
- **Explorer.** Added track-group selection, distance profiles with two time alignments, and possible stopover details that jump to the matching bird and date. Chrome verified the original replay controls and the new cross-group interactions down to 320 pixels. All four Java tests passed.
- **Deployment.** Built a Linux amd64 image archive with Maven and Jib and verified the Java entry point, non-root user, port, and packaged data. The runnable jar passed the local browser checks. Running the image on a Linux container host and publishing a public URL remain open. [Container build instructions](../README.md#run-in-a-container)

## 2026-11-30 — First migration replay

- **Archive.** Selected Charlie, Hansi, Linus B, and Mirabell from the 2018 white stork sample. Their records share a season and distinguish journeys that stayed in Europe from tracks that reached Morocco. The selected archive contains 9,078 GPS fixes after retaining the first fix in each 30-minute bucket and each bird's final fix. A second export matched the shipped CSV byte for byte. [Data and reproduction instructions](../data/README.md)
- **Replay.** Built play, pause, restart, adjustable speed, keyboard scrubbing, bird selection, and last-fix details. A six-hour gap threshold determines where the map leaves a break and shows the last known fix. The bundled Natural Earth basemap lets the replay run without a tile provider.
- **Java.** Spring Boot loads and indexes the curated data, serves inclusive track windows on virtual-thread request handlers, and packages the browser assets in the same jar. The internal replay clock lives in the browser for v0.1. The service logged zero invalid rows and duplicate timestamps on startup. [Run and API instructions](../README.md)
- **Verification.** The production frontend build and two Java importer tests passed. Chrome checks on the packaged jar covered track-window bounds, error responses, bird selection, playback, keyboard seeking, a real GPS gap, credits, and layouts down to 320 pixels wide.
- **Next milestone.** Publish the jar as a single container on a JVM-capable host, then add season selection and comparison. The jar passed local verification. The Docker build and public release are pending.

## 2026-11-30 — Project direction

- **Product decision.** Start with historical white stork migrations. The first demo follows a small set of tagged individuals on one timeline. More cohorts and species can follow once the first migration is usable.
- **Frontend decision.** Use React and TypeScript with Vite and MapLibre GL JS. The interface centres on the map, with a timeline and a selected-bird inspector.
- **Java decision.** Put import, validation, and time-windowed track reads in Java 25 and Spring Boot from v0.1. Add concurrent replay sessions and a repeatable virtual-thread benchmark as the atlas grows.
- **Data lead.** The early LifeTrack White Stork SW Germany archive is the starting candidate. The `moveVis` project documents a CC0 subset of 15 birds. The exact CSV export, selected cohort, and sample cadence are pending. [Published subset](https://movevis.org/reference/whitestork_data.html)
- **Next step.** Inspect the archive's fields and sampling gaps. Choose three to five birds with overlapping autumn coverage, then document the selection and use it to build the first import and map replay. [v0.1 release plan](ROADMAP.md#v01--first-migration-replay)
