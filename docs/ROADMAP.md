# Bird Airspace roadmap

First publish one migration season that anyone can replay. Then make the atlas useful for comparing birds and make the Java concurrency measurable. Release numbers describe scope and order. Dates will follow once we know the size and shape of the first dataset.

## v0.1 — First migration replay

The initial app uses the 2018 migration archive described in the [data notes](../data/README.md). Public hosting is pending.

- Curate three to five GPS-tagged white storks with overlapping coverage from one autumn season. Select a single start and end date and record the bird IDs, filters, and attribution so we can regenerate the demo.
- Build a repeatable Java importer that validates coordinates, preserves timestamps in UTC, orders records per bird, and reports invalid rows and duplicates. Bundle the curated output with Spring Boot and expose a bird catalogue and time-windowed track reads.
- Build the map, route trails, play and pause buttons, speed control, and keyboard-accessible timeline. Selecting a bird shows the track, observation time, and data source. Plot estimated movement only between sufficiently close observations based on a documented threshold. Show a gap and the last recorded time when observations are too far apart.
- **Release check.** A visitor can open a public URL, start the sample migration, jump backwards and forwards, and see where a track has missing data. The same source subset produces the same track windows on repeated imports.

The initial source is the 2013–2019 **LifeTrack White Stork SW Germany** archive. The `moveVis` authors document the CC0 data used for their sample. The first release bundles the curated 2018 cohort and displays its citation and sampling rules. [Movebank study citation](https://doi.org/10.5441/001/1.ck04mn78) · [Published subset and licence](https://movevis.org/reference/whitestork_data.html)

## v0.2 — Migration explorer

The local release adds a second group from the 2018 study. The image archive is built. Public hosting is pending.

- Index tracks by group, bird, and time. Java loads one archive per virtual thread during startup. The browser requests at most four track windows per group and two profiles per comparison, cancelling obsolete requests when the selection changes.
- Add filters for bird and group, a distance-over-time profile, and comparison on a shared calendar or by days since each bird's first displayed observation. Season selection will follow another season's data.
- Highlight possible stopovers using a documented distance and duration rule. Show the observation count and let visitors jump to the first recorded fix. [Analysis and data notes](../data/README.md#compare-journeys)
- **Release check.** A visitor can compare two journeys, switch time alignment, and explain a stopover from the observations that support it.

## v0.3 — Concurrent replay

The local release uses independent Java replay clocks and streams positions from the server. Public hosting is pending.

- HTTP commands update the selected session. Java calculates timestamped positions and emits them over server-sent events. The browser previews a seek while waiting for the server acknowledgement and applies snapshots in sequence order.
- Each replay writer runs on its own virtual thread by default. A writer holds one snapshot at a time and samples the current state before its next write. A reconnect starts with a fresh snapshot. Closed or expired sessions clean up their work. [JDK virtual threads guide](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html) · [Browser server-sent events guide](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- **Release check.** Two browsers can independently seek and pause. A stalled writer resumes with the latest position, and the published workload measures both executors under playback, seeks, and slow readers. [Replay benchmark](REPLAY_BENCHMARK.md)

## v1.0 — Public migration atlas

The release candidate is built, verified locally, and pushed to GitHub. Connecting the hosting account and running the smoke check against the published URL are the remaining release steps. [Deployment guide](DEPLOYMENT.md)

- Three featured journeys link directly to archived fixes or a documented gap. Shareable URLs restore the selected track group, bird, and paused replay time.
- The bird inspector opens as a drawer on phones. The atlas shows a text summary without WebGL and advances in daily steps during reduced-motion playback.
- **Release check.** Open and copy a shared journey on desktop or mobile, verify the position status, and follow the source citation. Run the [deployment smoke check](DEPLOYMENT.md#verify-the-deployment) against the published URL. Reviewers can reproduce the [Java benchmark](REPLAY_BENCHMARK.md) from the repository.

## v1.1 — Globe view

The globe is available in the local build. The detailed migration corridor opens by default.

- Rotate a globe with bundled world geography to see where a migration sits among the continents. Zoom back to the tracks with **Fit all routes**. [Basemap sources](../data/README.md)
- Projection changes preserve the selected bird, replay time, and connection to Java. The view choice also persists when switching track groups in the same visit.
- **Release check.** Switch views with a paused journey open, verify the same observation in both views, seek while the globe is active, and check the projection controls on a phone.

## v1.2 — Complete the 2018 sample

The local build now includes all 15 white storks and 28,249 retained fixes from the pinned sample. [Groups and source](../data/README.md#white-storks)

- Add seven birds across the Northern Spain and Iberia and beyond groups. Keep the original group and bird identifiers so archived journey links continue to resolve.
- Import the four files in parallel with one Java virtual thread per file. Keep each map replay to at most four tracks while allowing comparisons across any two groups.
- **Release check.** Regenerate all four CSVs, open a new group's journey link at an exact GPS fix, and jump from a cross-group comparison to a possible stopover.

## v1.3 — Track overlap

- Java aggregates recorded positions into half-degree cells once at startup. Each cell counts distinct birds across all groups and dates. [Method](../data/README.md#track-overlap)
- An optional layer shows the counts below the individual replay trails in both map projections. The browser fetches the layer when first enabled.
- **Release check.** Compare the API response with the CSVs, enable the layer by keyboard and touch, and switch projections and track groups during use.

## v1.4 — Historical wind

- Bundle daily NOAA reanalysis vectors across the 2018 migration corridor. Java reads the fields into an index by UTC date and serves them alongside the replay API. [Source, resolution, and export](../data/README.md#historical-wind)
- Show wind direction and speed in both projections. Request a new field when replay crosses a UTC date boundary and cancel requests superseded by a seek.
- **Release check.** Compare all bundled days with the API, seek across two dates with an in-flight request, and check the wind legend at 320 pixels.

## v1.5 — Wind at stopovers

- Index each daily wind field by model grid coordinate in Java. Include the local sample, speed, and direction in the existing journey response for each possible stopover. [Sampling method](../data/README.md#compare-journeys)
- Show the daily wind at the stopover's first fix in the comparison panel. Jump to that exact observation to see its location and the daily field with Wind enabled.
- **Release check.** Match stopover samples against the bundled grid, exercise a UTC date boundary, and open the same stopover in the comparison and on the map at phone and desktop widths.

## v1.6 — Java replay diagnostics

- Report the observed writer type on replay stream frames. Show first-frame time, received frames, and reconnects for the current browser session.
- Put the virtual-thread and fixed-platform-pool load results next to the live measurements in the atlas. [Benchmark method and measurements](REPLAY_BENCHMARK.md)
- **Release check.** Open the panel against each writer mode, interrupt and reconnect an event stream, and rerun the 64-viewer workload.

## v1.7 — Spring migration on the eastern flyway

- Add three GPS tracks from the CC0 eastern flyway archive. Java indexes the fifth input file alongside the four autumn groups and builds overlap grids by season. [Study, selection, and reproduction](../data/README.md#spring-2016)
- Group the track selector by season and use the worldwide map for the new corridor. Cross-season comparisons start at each bird's first day and allow calendar alignment with years shown.
- **Release check.** Restore Gili's first fix from a link, fit the full route in both projections, and compare spring 2016 with autumn 2018 at desktop and phone widths.

## v1.8 — Winds on both flyways

- Bundle NOAA's 2016 daily fields for the eastern flyway. Java indexes the two wind archives by UTC date and uses that index for the overlay and stopover samples. [Coverage and reproduction](../data/README.md#historical-wind)
- Keep the Wind view active across season changes so the next replay shows the field for its own date. Both seasons use the same pressure level and grid resolution. The overview uses fewer arrows and the full grid appears when zoomed in.
- **Release check.** Compare all 158 daily API responses with the exports, match stopover samples against each grid, and switch between the eastern and western flyways with Wind enabled.

## v1.9 — Daily winds during a stopover

- Java returns the daily winds for a recorded stopover span using the grid point nearest its first fix. [Sampling method](../data/README.md#compare-journeys)
- The journey comparison requests the series when a visitor expands **Wind during stay** and shows speed and compass direction by date.
- **Release check.** Verify UTC date boundaries and missing days, match both seasons' series against the wind exports, and open the chart by keyboard and touch.

## v1.10 — Wind speed along journeys

- Java samples regional wind at the first GPS fix of each UTC day along the route. [Sampling method](../data/README.md#compare-journeys)
- Compare two birds' daily wind speeds by calendar date or elapsed days. Show the mean and sample count for each bird, with a list of individual readings.
- **Release check.** Match all profile points to both archives, verify breaks across missing samples, and switch the chart between distance and wind on desktop and mobile.

## v1.11 — Side-by-side replay

- Open the selected birds on two maps in **Compare journeys**. Each map has its own controls and can switch independently between Map and Globe.
- Java limits each session to the selected bird's time span and streams that bird's positions. Closing the panel releases both sessions. Changing one selection replaces its session and preserves the other clock.
- **Release check.** Run two sessions concurrently, seek or pause one while the other continues, verify endpoint clamping and cleanup, and open the stacked maps at 320 pixels.

## v1.12 — Shared elapsed-day controls

- Seek or start both maps at the same number of days since each bird's first fix. The shared slider uses the whole days of the shorter journey.
- Send the requested timestamp with each play command so Java starts each clock at the selected point. The individual controls can then move either replay.
- **Release check.** Verify both exact timestamps for an autumn and spring pair, pause both, then seek just one. Check keyboard and touch access and change one selected bird during the comparison.

## v1.13 — Shareable comparisons

- Copy a link to the selected pair of birds, chart, and time alignment. Open the link at **Compare journeys**, ready to inspect the two routes or start the paired replays.
- Check the bird identifiers against the archive catalogue before fetching profiles. Restore a valid comparison when navigating back from an individual journey.
- **Release check.** Copy and reopen a comparison across seasons, verify browser history and keyboard access, and open it on a 320-pixel screen.

## v1.14 — Route progress on the map

- Draw a solid line up to the selected bird’s replay position. Show later parts of the archived route as a dashed line and give the other birds’ routes less emphasis.
- Keep the same six-hour gap rule as the replay. Follow the Java position stream on the main map, globe, and both comparison maps. Keep completed route parts on the map so only the short section leading to the current position needs new coordinates.
- **Release check.** Match the line tip to a Java estimate between fixes, verify that a GPS gap stays open, seek backward, switch birds and projections, and read the legend at 320 pixels.

## v1.15 — Shaded relief for both flyways

- Add subdued Natural Earth relief under borders, routes, markers, and analytic layers in both projections. Use the same tiles for the side-by-side maps.
- Serve the global WebP tiles from the Java package. Render the vector map and route layers while relief tiles load.
- **Release check.** Verify terrain on the western and eastern routes and the globe. Block tile requests and confirm the vector map and replay still work. Check the mobile layout and confirm all map requests stay on the application origin.

## v1.16 — Ospreys and comparisons between species

- Import four GPS-tagged ospreys from a CC0 study of autumn migration from Germany to West Africa. Publish the data window and a reproducible export.
- Include species and region in the Java catalogue. Update the species card and map labels when a group changes. Let visitors compare and run an osprey and a stork side by side through independent Java replay sessions.
- **Release check.** Match the Java tracks to the published export. Check the exact osprey featured link, species labels, maps at 320 pixels, and comparisons across species. Confirm that a wind chart keeps available stork data alongside an osprey with no samples.

## v1.17 — GPS altitude during replay

- Preserve tag altitude on the osprey’s archived fixes and include it in Java replay snapshots. Keep all horizontal fixes and omit altitude when a reading is missing.
- Show a profile with a replay cursor and a jump to the highest recorded value in the main and side-by-side replays. Break the plot at missing readings and GPS gaps.
- **Release check.** Match the exported readings, preserve recorded zero, seek to the featured fix and peak, and review the chart at 320 pixels. Run the stork replays through the same test suite.

## v1.18 — Sustained mixed-replay benchmark

- Test whole-cohort and single-bird streams across both stork seasons and the osprey archive under the same recurring seek workload.
- Compare virtual writers with platform pools of 32 and 64. Report which viewers receive playback frames near the end of each run, alongside timing and resource measurements.
- **Release check.** Repeat each configuration after the same warm-up. Verify the actual writer type, command and stream outcomes, cleanup, and the browser diagnostics on desktop and mobile.

## v1.19 — Compare GPS altitude

- Add GPS altitude as a shareable chart. Use calendar dates or days since the first GPS fix and draw the two birds on one altitude scale.
- Use Java to return measured points, mark gaps and missing readings, and identify each bird’s earliest highest reading. Open those fixes on the replay map from the comparison cards.
- **Release check.** Verify every measured point and gap, two osprey lines, an osprey paired with a stork, retry after a failed load, shared links, and the 320-pixel layout.

## v1.20 — Common cranes from Lithuania

- Add three historical common crane tracks as a third species. Publish the selection window, source credit, and reproducible 30-minute sampling.
- Add Baltic map labels and open Crane 15015’s first retained fix in Spain from **Featured journeys**. Reuse the Java replay, track overlap, and side-by-side comparison controls.
- **Release check.** Verify all retained fixes, the three recorded endpoints, the exact featured link, a crane paired with a stork, and the phone layout.

## v1.21 — Crane altitude and vertical references

- Add the common crane study’s mean-sea-level altitude to the replay and comparison charts. Apply the documented HDOP and satellite-count screen to the altitude field while preserving all horizontal fixes.
- Show the altitude reference for each bird in a mixed comparison. Mark unavailable readings as gaps and keep the existing peak-to-map controls.
- **Release check.** Match all exported readings and exclusions to the source, preserve signed values, and verify the recorded, unavailable, and peak states on Java’s stream and the phone layout.

## v1.22 — Finer terrain along the migration routes

- Add a higher-resolution Natural Earth relief tier to the existing raster source, with global coverage on the map, globe, and paired replays. Keep terrain requests on the Java service.
- **Release check.** Regenerate both raster tiers, compare close-up views of both flyways, measure relief transfers and frame timing at 320 pixels, and seek the replay with the detail tiles blocked.

## v1.23 — Daily winds along the crane migration

- Bundle a daily 850 hPa wind field for the common crane study window, including every retained fix’s nearest grid point. Use the same NOAA product and sampling rules as the stork archives.
- Enable the **Wind** map layer and **Wind during stay** for cranes. Compare a crane and a stork by days since the first recorded fix.
- **Release check.** Regenerate the NOAA archive, match route and stopover samples to the exported vectors, and check two dates, cross-species comparisons, and touch controls at 320 pixels.

## v1.24 — Headwinds and tailwinds along recorded tracks

- Use Java to project the daily NOAA wind onto the direction of travel for the first qualifying segment of each UTC day. Keep the original wind speed profile for general weather comparisons.
- Add a signed, shareable **Along-track** wind chart. Open a sampled segment’s first GPS fix from either bird’s list.
- **Release check.** Verify the sign for opposing, following, and perpendicular winds, confirm gaps across excluded days, compare the API with an independent calculation, and exercise the chart and replay links on desktop and mobile.

## v1.25 — Daily winds along the osprey migration

- Bundle the 2011 NOAA daily fields from northern Germany to West Africa so all three species can use the same wind layer and comparison methods.
- **Release check.** Regenerate the archive, confirm the nearest model point for every osprey fix, match the daily and along-track samples, and verify the wind map and cross-species comparison in Chrome at desktop and phone widths.

## v1.26 — Replay benchmark across all three species

- Add whole-cohort and individual crane replays to a sustained workload with storks and ospreys. Balance seeks across all eight profiles and verify the bird IDs in the streamed frames.
- Repeat the virtual-thread and 32- and 64-writer platform-thread trials. Publish per-trial counters and show playback coverage by archive in the browser diagnostics.
- **Release check.** Verify the writer reported by Java, compare the per-profile coverage and completed command counts, and check the diagnostics on desktop and at 320 pixels.

## v1.27 — Deployment stream verification

- Verify the Linux image contents and the packaged Java service on Render’s expected port.
- Extend the deployment smoke check to reconnect to the same replay and wait for a paused heartbeat. Verify the seek and heartbeat through a forwarding proxy.
- **Hosting check.** Apply the Blueprint in a Render workspace with access to the repository and run the smoke check against the assigned HTTPS URL.

## v1.28 — Portfolio launch check

- Verify the compiled browser entry and provide a smoke preset for the featured crane replay. Check the recorded coordinates, altitude, and Java writer reported by the stream.
- Update the browser title and description to cover all three species. Verify the featured link and its pause state at desktop and phone widths.

## v1.29 — Live diagnostics for paired replays

- Show Java’s writer type, first-frame time, playback frames, and reconnect count for each of the two maps when diagnostics are enabled.
- **Release check.** Play and pause the maps independently, reconnect one stream, replace one bird, and use the diagnostics at 320 pixels. Verify both configured writer modes.

## v1.30 — Shareable paired stream demo

- Preserve the open paired view and its Java diagnostics setting in comparison links. Focus the paired heading when the saved view opens and start each replay paused at the first fix.
- **Release check.** Copy and reopen chart, paired, and diagnostics views. Verify fresh sessions, browser Back, invalid link handling, and the phone layout.

## v1.31 — Verify the paired demo on the deployment host

- Add a launch check that opens two bird-scoped Java streams over the same host used by the browser. Verify both first fixes and the live writer, then play the stork and confirm the crane continues to send paused heartbeats.
- **Release check.** Run the deployment command through a streaming proxy in both writer modes. Check that both sessions are removed after success or failure.

## v1.32 — Open the Java replay demo from the atlas

- Link from above the main map to the stork and crane replays with diagnostics already open. Give visitors one action to try so they can see the two playback counters move independently.
- **Release check.** Open from the keyboard and a phone, follow the link in a new tab, reopen after collapsing the panel, and verify both clocks start paused.

## v1.33 — Compare movement by UTC day

- Aggregate recorded GPS segments into daily distances in Java. Compare daily movement across all three species and inspect the hours covered by each sample.
- **Release check.** Match the daily totals, gaps, and contributing fixes against the archived CSVs. Open a shared chart, change time alignment, and jump from a sample to its recorded GPS fix.

## v1.34 — See a day’s movement on the map

- Highlight the recorded segments included in a bird’s daily movement sample. Follow the current UTC date while scrubbing and let visitors fit or share the highlighted route.
- **Release check.** Match highlighted endpoints and segment counts to the Java samples. Verify the map and globe, missing dates, link restoration, and touch controls at 320 pixels.

## v1.35 — Compare highlighted routes side by side

- Add a paired control that highlights the GPS segments for each bird’s UTC replay date. Preserve its setting in share links alongside Java diagnostics.
- **Release check.** Verify both highlights after a shared seek and after moving one clock independently. Check that toggling the layer keeps both Java sessions open, and test sharing and the phone layout.

## v1.36 — Share the selected elapsed day

- Save the shared slider’s position in paired links. Open both clocks paused at that elapsed day with the selected highlights and diagnostics.
- **Release check.** Verify exact opening times, independent controls, Back navigation, a day beyond the common track range, and older links that start at the first fixes.

## v1.37 — Coordinate both clocks in Java

- Send shared seek, play, and pause as one Java request. Apply both commands at one monotonic timestamp while each replay continues to stream independently.
- **Release check.** Verify equal elapsed playback, rejection of a missing session, overlapping requests with reversed targets, and the shared controls on desktop and phone.

## v1.38 — Show the result of a shared command

- Show the last shared action, the gap between the elapsed clocks sampled by Java, and browser request round trip in paired diagnostics.
- **Release check.** Verify a shared seek produces zero gap and that advancing one bird changes the gap on the next shared pause. Check delayed and failed responses, bird replacement, and the phone layout.

## v1.39 — Show when each replay stream receives a shared command

- Add a delivery time per bird using the first decoded event frame that carries the command’s revision or a later one. Keep early frames while waiting for the HTTP response.
- **Release check.** Verify early and late delivery, a skipped revision, a timed-out stream, and the readout on a phone.

## v1.40 — Measure shared commands under load

- Offer 32 Linus B and Crane 15015 pairs and measure the shared HTTP commands and the frames delivered to both streams.
- **Release check.** Run the same workload twice with virtual threads and with pools of 32 and 64 platform writers. Record how many commands reached both streams, one stream, or zero streams before the trial ended.

## v1.41 — Compare paired trials inside the atlas

- Show the recorded outcomes for the three writer configurations in the paired diagnostics. Let visitors inspect either trial or combine both.
- **Release check.** Match each selected view to the raw results, verify the live replays keep their sessions during filtering, and check the desktop, phone, and build paths.

## v1.42 — Verify the deployment image in GitHub Actions

- Build the Render Dockerfile on Linux and run the Java tests during the build. Verify the packaged browser assets, featured crane, and paired stork and crane streams with both Java writer modes.
- **Release check.** Confirm the workflow on `main`, with the container listening on the host-provided port. Run the HTTPS deployment check separately once the public service is assigned. [Deployment checks](DEPLOYMENT.md#check-the-container-on-github)

## v1.43 — Plot shared command delivery

- Plot the HTTP response and both stream arrivals for the latest shared command on the same browser timeline. Keep the elapsed replay clock gap and exact delivery values in the readout.
- **Release check.** Verify a frame arriving before the HTTP response and another arriving afterward. Exercise an empty lane, timeouts, bird replacement, and touch at 320 pixels.

## v1.44 — Replay two birds on one map

- Overlay both coloured routes on one map or globe while preserving each bird’s Java clock, controls, and UTC movement highlight. Fit the full extent of both tracks and save the layout in comparison links.
- **Release check.** Match both markers to Java’s snapshots, change one bird’s day and then its selection, and verify session continuity, the phone layout, and the text fallback.

## v1.45 — Measure the distance between replay positions

- Show the great-circle distance between the shared map’s two markers. Connect them with a dotted line and report when a position is estimated or unavailable.
- **Release check.** Match the distance to the streamed coordinates. Advance one bird independently, seek across a GPS gap, and verify the readout in the globe, on a phone, and without WebGL.

## v1.46 — Compare separation across a migration

- Use Java’s replay interpolation and gap rule to sample both birds once per elapsed day. Chart their great-circle distance and show each sample’s date and position source.
- **Release check.** Match the samples to both archives and verify the day selection, missing distances, and sharing. Opening a sample should create paused sessions at its timestamps or seek both open sessions with one Java request.

## v1.47 — Find shared GPS coverage within each day

- Offer a separation sampling mode that finds the earliest common time within an elapsed day. Use the same recorded fixes and short-gap interpolation as the replay.
- **Release check.** Match the selected times to an independent intersection of both tracks’ coverage. Verify exact sample jumps, paired seeks, links with a time offset, and the original start-of-day mode.

## v1.48 — Show the GPS windows behind the daily sample

- Plot both tracks’ usable times and their overlap for the selected elapsed day. Include isolated fixes and show where the replay’s six-hour rule leaves a gap.
- **Release check.** Compare all windows against the archive, verify the panel loads on demand, then open a window’s start on the shared map and restore it from a link.

## v1.49 — Plot distance through the shared GPS windows

- Sample distance at the start and end of every shared window and at each whole hour inside it. Make those samples selectable on the within-day chart.
- **Release check.** Verify the samples and position sources against the archive, keep gaps between windows, and open an hourly point and a boundary on the map with exact share links.

## v1.50 — Give portfolio visitors an Atlas tour

- Add three illustrated stops for an archived crossing, a shared map with its distance sample, and the live Java replay diagnostics. Reuse the credited species photos.
- **Release check.** Open each destination from the tour, verify that the shared link restores both clocks and the coverage sample, and check keyboard, Back navigation, new tabs, and the phone layout.

## v1.51 — Demonstrate Java stream recovery

- Reconnect either bird’s event stream from the paired diagnostics and time the next fresh frame. Keep both Java sessions and their clocks active.
- **Release check.** Delay the first recovery frame, verify that the other stream continues, and check the paused and playing states, reconnect counters, and phone controls.

## v1.52 — Show which Java writer connection changed

- Number writer attachments within each Java replay session and show that number in the paired diagnostics. Keep the previous number visible until the replacement supplies a fresh frame.
- **Release check.** In both writer modes, reconnect the crane on its paused replay while the stork advances on its original connection. Verify that a paired seek reaches both streams afterward and that a new replay starts at connection 1.

## v1.53 — Measure how long Java takes to start a stream

- Attach Java’s elapsed time from accepting an event request to starting its writer task. Show it alongside the browser’s first-frame recovery time in the paired diagnostics.
- **Release check.** Compare spare and occupied writer slots, verify the measurement stays fixed across frames on one connection, and delay a browser frame to check that only the browser timing reflects that delay.

## v1.54 — Replay two birds at the same UTC time

- Offer a UTC timeline when the two tracks overlap. Apply shared seeks and playback at one timestamp and stop shared playback at the end of the overlap. Save the selected timestamp in comparison links.
- **Release check.** Compare two storks near Gibraltar at the same instant, verify the Java cutoff and session continuity, and check exact links, pairs with disjoint dates, and 320-pixel touch. [Gibraltar example](../README.md#bird-airspace)

## v1.55 — Chart separation by UTC date

- Sample both tracks at the same instant on each overlapping UTC date. Support midnight and first shared position, expose gaps, and open the selected time on the shared map.
- **Release check.** Match the samples against the archived fixes, including partial days and disjoint recordings. Verify chart and map links, paired seeks, the elapsed-day chart, and the phone layout.

## v1.56 — Show GPS coverage within a shared UTC date

- Align both tracks’ usable windows from midnight UTC and plot distances at each shared boundary and whole hour. Open a point on the shared map and restore it from the comparison link.
- **Release check.** Match windows and samples to both archives, including dates with gaps and the last partial date. Verify lazy loading, paired seeks, exact links, and the 320-pixel layout.

## v1.57 — Find the closest sampled positions

- Plot the shortest hourly or shared-window boundary distance each day. Mark the closest sample across the chart and let visitors open its exact timestamp on the shared map.
- **Release check.** Match each minimum to the coverage samples, including equal distances, gaps, and isolated fixes. Verify the chart selection, exact share links, and touch controls.

## v1.58 — Frame both replay positions

- Let visitors frame two available positions at close range or fit both full routes. Save the framing preference in comparison links and add the 135 m stork sample to the Atlas tour.
- **Release check.** Verify the two markers at close zoom, map and globe transitions, route reset, share restoration, GPS gaps, and 320-pixel touch.

## v1.59 — Find the closest sampled pairs in a season

- Rank the closest UTC samples across every pair of birds in a season. Reuse one result per season and run the analysis independently of the replay writer pool.
- **Release check.** Match the rankings to the paired charts for all four seasons. Open an exact result on the map, test first use and retry, and verify that the ranking can finish while the platform replay writer is occupied.

## v1.60 — Rank pairs within a UTC date range

- Keep daily pair samples in each season’s cache so visitors can change the date range and open exact stops on the map. Support either inclusive UTC date bound and a reset to the full season.
- **Release check.** Match filtered results from all seasons to the paired charts. Verify single-day and open-ended ranges, empty and invalid requests, season switching, and touch at 320 pixels.

## v1.61 — Find the closest sampled pairs for one bird

- Let visitors select one bird across the groups in a season. Keep the applied UTC date range and show how many of the bird’s possible pairs have a usable sample. Reuse the shared season index and open each result at its exact sample.
- **Release check.** Match every bird’s results to the season rankings, including empty dates and birds in the wrong season. Verify fast filter changes, exact links, and touch at 320 pixels. Check concurrent season, date, and bird queries while both Java replay writers are streaming.

## v1.62 — Show when Java shares an index build

- Show whether a season ranking request started a build, joined it, or reused the finished index. Measure the index build and the current ranking with Java’s monotonic clock.
- **Release check.** Verify the three states with a held worker and observe overlapping requests on a fresh packaged atlas. Check the browser timing on desktop and at 320 pixels. In each replay writer mode, verify that concurrent requests report the same build time. [Season analysis timing](REPLAY_BENCHMARK.md#season-analysis-timing)

## v1.63 — Compare distances in a season matrix

- Show each pair once in a colour-coded matrix with distances, estimates, and missing samples. Keep the same filters, sample links, and Java ranking response for both views.
- **Release check.** Match the matrix cells to every season’s rankings, including days with incomplete coverage and one-bird queries. Verify the fixed headers and exact map links by keyboard and touch at 320 pixels.

## v1.64 — Share a season ranking

- Copy an address for the chosen season, bird, applied UTC dates, and ranked list or matrix. Open linked rankings automatically and focus the panel when the archive is ready.
- **Release check.** Copy a dated matrix, open it in a new tab, and return from a sample on the map. Verify one-sided dates, invalid filters, clipboard fallback, and 320-pixel touch.

## v1.65 — Feature the stork matrix in the Atlas tour

- Open the autumn stork matrix at 7–12 September 2018 from a tour card illustrated with the rendered matrix. Visitors can see the Java timing, change the dates, or open a sample on the map.
- **Release check.** Verify the date bounds, 90 sampled pairs, the exact top sample, the warm index on clearing the dates, and the tour layout by keyboard and at 320 pixels.

## v1.66 — Count close samples by UTC date

- Chart each day’s comparable pairs and the subset within 1, 10, or 100 km. Reuse the season index for both the chart and the rankings. Open any date’s matrix with the same bird filter.
- **Release check.** Match every daily count to the corresponding ranking across all seasons. Verify date and bird filters, empty days, retry, paired replay links, and touch at 320 pixels. Run the count and rank queries simultaneously while both Java streams are open.

## v1.67 — Rank pairs by close days

- Rank the pairs by how many UTC dates reached the selected sampled separation. Show shared sample days alongside close days. Open each pair’s exact closest sample.
- **Release check.** Compare the rankings with the daily results across all seasons. Check threshold boundaries, date and bird filters, empty results, and exact replay links at 320 pixels. Verify that the new query shares the same Java index with counts and rankings while both streams are open.

## v1.68 — Inspect the dates behind a close-day ranking

- Show qualifying samples, farther samples, and GPS gaps on a timeline for each ranked pair. Report the longest consecutive run and open the closest sample on any sampled date.
- **Release check.** Match histories to the daily rankings for every pair. Verify that gaps and farther samples interrupt a run, including a clipped UTC range. Check retry, switching pairs, and touch playback at 320 pixels.

## v1.69 — Share a pair’s exact timeline date

- Save the pair, threshold, applied UTC filters, and selected date in a link. Restore the selected date and focus the expanded timeline when the archive is ready.
- **Release check.** Copy a GPS gap and a sampled date, open them in a new tab, and return from the replay. Check a pair outside the first six results, invalid link fields, and clipboard fallback at 320 pixels.

## v1.70 — Follow the selected bird with the replay camera

- Move the main map and globe with the selected bird’s GPS or estimated position. Hold the camera through gaps, keep the current zoom, and allow dragging, keyboard panning, or fitting the routes to give the viewer control. Save the follow setting in journey links. [MapLibre camera API](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#jumpto)
- **Release check.** Compare the camera to live Java frames and known samples. Check zoom, projection changes, gap recovery, shared links, and touch at 320 pixels.

## v1.71 — Download the dates behind a pair timeline

- Add a CSV download for the displayed pair, UTC range, and distance threshold. Java uses the existing season index for the download and the interactive timeline. Keep each day’s exact sample and estimate flag, with empty readings on gap dates.
- **Release check.** Compare the exported rows with the JSON histories across all four seasons. Verify a keyboard download, 320-pixel touch, and concurrent export and analysis requests with both Java replay streams open.

## v1.72 — Watch parallel season analyses during replay

- Run three live season queries from the paired replay diagnostics. Display how each request obtained its Java index, the shared build duration, the individual Java query duration, and the browser response time.
- **Release check.** Open both Java streams and capture the timing headers during a cold run and a repeat. Verify that a playing bird keeps receiving frames, the paused bird stays paused, and a failed query can be retried while successful results remain visible. Check keyboard and 320-pixel touch access.

## v1.73 — Show Java’s GPS archive imports

- Record when each GPS import task starts and finishes during startup and capture its observed thread type and validation counts. Plot the real import intervals on a common timeline in **Java replay diagnostics**.
- **Release check.** Match the report to the seven CSV files and catalogue. Check the bars against their recorded times, both replay writer modes, loading on demand, retry, and 320-pixel touch.

## v1.74 — Follow both birds on the shared map

- Reframe the shared camera when either usable replay position approaches the viewport edge. Hold through GPS gaps and give manual map gestures priority. Save the follow setting in comparison links.
- **Release check.** Track both Java streams through a shared seek, independent playback, a GPS gap, and recovery. Verify map and globe, resize, manual controls, older close-up links, and 320-pixel touch.

## v1.75 — Colour routes by ground speed

- Calculate average speed between consecutive GPS fixes in Java and colour the selected bird’s route on the map and globe. Keep GPS gaps open and show the interval under the replay cursor. Save the layer in journey links. [Ground speed method](../data/README.md#ground-speed)
- **Release check.** Compare the speeds with the archived fixes for every bird. Check exact boundaries, midnight, gaps, a cancelled selection, and link restoration by touch at 320 pixels.

## v1.76 — Compare daily ground speed

- Calculate each UTC day’s speed from its sampled distance and duration. Show two birds on a shared scale and retain the coverage and first contributing fix for every result.
- **Release check.** Match every speed and interval count to the archives. Verify both alignments, missing days, retry, share restoration, and the jump to the first interval on the speed map from a 320-pixel screen.

## v1.77 — Show ground speed in paired replays

- Load both birds’ speed profiles alongside the Java replay streams. Use one colour scale on the separate maps and on the shared map, with a current interval readout for each bird. Keep the profiles available when changing layouts and restore the layer from comparison links.
- **Release check.** Check both routes against Java’s samples, seek one bird into a gap, retry a failed profile, replace a bird, and verify that switching map layouts preserves both streams. Reopen the comparison at 320 pixels.

## v1.78 — Inspect the live Java writer pool

- Show how many writer tasks are active and waiting in the running Java process. Display the platform pool and queue capacities and refresh the counts while the panel is open.
- **Release check.** Occupy a one-worker platform pool, queue another stream, and verify it starts when the first ends. Compare the live counts with virtual mode and check retry, polling cleanup, and 320-pixel touch.

## v1.79 — Release a Java writer from the paired replay

- Release a paused bird’s Java stream and resume it at the same replay position. Scope the release to the writer connection so a repeated request leaves a newer writer attached.
- **Release check.** Watch a queued bird start when a platform worker is released. Verify the paused time and session on resuming, check a repeated release, and compare the live counts against virtual writers at desktop and phone widths.

## v1.80 — Start the replay while the map is loading

- Download MapLibre and its styles separately from the atlas shell. Start the GPS archive and Java replay independently of the map, and keep the track summary and paired distance available if the renderer fails.
- **Release check.** Compare production bundle sizes. Hold the map request while seeking the main replay, then verify that the map opens at the current position. Check the shared map, renderer failure, and touch at 320 pixels.

## v1.81 — Compare Java writer scheduling in one browser run

- Run five frames for each of three archived storks on virtual threads and a one-worker platform pool. Plot both sets of Java task intervals on one time scale in the paired diagnostics.
- **Release check.** Check that both executors receive the same storks and return advancing frames. Verify the platform queue and virtual task overlap while both live replays stay connected. Check retry and 320-pixel touch.

## v1.82 — Follow Ana and Paqe from Kosovo to Tanzania

- Bundle the reproducible 2017 autumn and first winter subset from the LifeTrack White Stork Kosova study. Import it with the other GPS archives on a Java virtual thread. Offer both birds in the atlas and open Paqe’s southernmost fix from Featured journeys. [Source and sampling](../data/README.md#autumn-2017)
- **Release check.** Regenerate both eastern flyway archives, match the new catalogue and Java stream to the GPS fixes, and verify map and globe, paired comparisons, and touch at 320 pixels.

## v1.83 — Winds from Kosovo to Tanzania

- Bundle daily NOAA wind fields for Ana and Paqe’s archive through their first winter. Export each calendar year’s slice and use the existing Java index for the overlay, stopover samples, and journey comparisons. Put the legend below the map to keep the route visible on phones. [Coverage and reproduction](../data/README.md#historical-wind)
- **Release check.** Match the 239 daily fields and both birds’ samples against the export. Seek across 31 December and 1 January with Wind active, then check the comparison charts and touch at 320 pixels.

## v1.84 — Compare historical winds on paired replay maps

- Show each bird’s daily wind field on its own replay map. On the shared map, let the visitor choose which bird’s UTC date controls the arrows. Save the layer and chosen bird in comparison links.
- **Release check.** Change one bird’s date while the other remains paused. Check retry, cancelled requests, map and globe, layout switches, and link restoration at 320 pixels. Verify both Java replay connections throughout.

## v1.85 — Show which way the birds travelled

- Place direction arrows along the archived route in timestamp order. Retain the GPS gap breaks and colour the arrows by bird on the shared map. Save the layer in journey and comparison links.
- **Release check.** Verify arrow orientation on northbound and southbound routes, the two colours on an overlapping route, and the layer on the map and globe. Check links, live replay connections, and touch at 320 pixels.

## v1.86 — Download the tested Java atlas

- On a manual GitHub Actions run, package the jar from the tested container with its SHA-256 checksum. A reviewer with repository access can download it and run the browser demo with Java 25.
- **Release check.** Verify the workflow completes, the extracted jar matches its checksum, and the download serves the atlas and both Java writer modes.

## v1.87 — Change the platform pool size in the browser

- Let visitors choose one to three platform workers for the same three-stork writer comparison. Show how many measured tasks overlap on the shared Java time axis.
- **Release check.** Verify each count, worker warm-up, input validation, and overlap while both replay streams stay open. Check the selector, retry, and the timelines at 320 pixels.

## v1.88 — Map recorded GPS altitude

- Colour individual crane and osprey fixes using the archived tag altitude. Use the same bands on map and globe, identify each study’s vertical reference, and restore the layer from journey and paired replay links.
- **Release check.** Match the plotted GPS points to Java’s track response, including zero, negative, and missing readings. Check the separate and shared layouts, a mixed pair with a stork, and touch at 320 pixels.

## v1.89 — Inspect and replay an altitude fix

- Select a plotted fix on the map or globe, or browse a bird’s recorded readings with the keyboard. Show its timestamp and source reference, highlight the selected point, and pause the existing Java replay at the chosen fix.
- **Release check.** Match the selected fixes and seek responses to the archived data. Verify zero and negative readings, keyboard and touch controls, and independent seeks on the shared map while both Java streams stay open.

## v1.90 — Share two independent replay times

- Offer a link to the latest confirmed time of each bird in **Share comparison**. Keep the shared slider setting in the link and restore both Java replays paused, even when their dates differ.
- **Release check.** Open a snapshot in a new tab and from browser history. Check invalid timestamps, the shared-slider option, a released stream, and clipboard or manual copy at 320 pixels.

## v1.91 — Follow five more ospreys across Africa

- Add the reproducible Autumn 2008 tracks from the pinned Dryad study. Import the new group on its own Java virtual thread and offer a featured fix in Chad and a same-time comparison with an osprey in Senegal. [Source and sampling](../data/README.md#autumn-2008)
- **Release check.** Reproduce both osprey exports and match the new catalogue, altitude, and replay frames to the fixes. Verify the two destinations on map and globe and the paired controls at 320 pixels.

## v1.92 — Add historical winds to the 2008 osprey routes

- Bundle NOAA daily winds at 850 hPa for all 122 UTC dates, using the same regional grid as the 2011 osprey archive. Enable the map overlay, daily and along-track charts, and wind during stopovers. [Historical wind](../data/README.md#historical-wind)
- **Release check.** Match every field and route sample to NOAA and the archived fixes. Check both birds’ map dates and the shared wind selector while their Java replays stay connected at desktop and phone widths.

## v1.93 — Read the winds near replay positions

- Show the nearest model grid point, wind speed and downwind bearing beside each active replay position. Mark the model point with a ring in the route colour. Use the selected wind field for both readings on the shared map and the individual dates on separate maps.
- **Release check.** Match browser readings to the Java wind fields and the live frames. Compare separate and shared dates, GPS gaps, and map and globe at desktop and phone widths.

## v1.94 — Compare winds from two Java replay dates

- Let the shared map read the winds from each bird’s Java frame. Keep the arrow field on the selected map date and save the readings setting in comparison links.
- **Release check.** Match recorded and estimated positions to their frame samples. Seek through a gap, change the map date, and recover a failed arrow request while both Java sessions continue. Reopen a shared link at desktop and phone widths.

## v1.95 — Watch two Java streams on one timeline

- Plot browser arrival times for both Java event streams on a rolling ten-second window. Mark playback frames, paused frames, and writer changes, and let visitors freeze the view while the streams run.
- **Release check.** Match both lanes to the live event streams, and verify that paused frames, writer changes, and shared command timings appear together. Check freeze, resume, bird replacement, and touch at 320 pixels.

## v1.96 — Compare Java and browser frame spacing

- Add a writer-relative timestamp to streamed Java frames. Plot playback intervals from the writer and browser on one scale for both replays. Keep the current plot available in a frozen timeline.
- **Release check.** Match the bars to decoded frames and hold one stream’s browser delivery to confirm that only its browser intervals change. Verify commands, reconnects, and 320-pixel touch controls.

## v1.97 — Download a frozen Java frame trace

- Export both visible lanes as one CSV with replay timestamps, writer metadata, and the same playback intervals used in the charts.
- **Release check.** Match the rows to the frozen marks and decoded frames, including a writer change. Download twice during live playback, replace one bird, and check keyboard and touch at 320 pixels.

## v1.98 — Follow two cranes back to Lithuania

- Add the spring 2017 tracks of Cranes 15015 and 16121 from the pinned Lithuanian study. Reuse the autumn sampling rules and import the spring cohort on its own virtual thread. Label both seasons where the same tag appears in a comparison.
- **Release check.** Reproduce both crane exports and match the spring fixes and altitude to Java’s responses. Open the northbound feature and compare seasons on a shared map and globe at desktop and phone widths.

## v1.99 — Winds on the cranes’ spring return

- Add daily NOAA winds for both spring 2017 crane tracks on the existing crane grid. Enable the overlay, wind charts, stopover readings, and Java frame samples for the new season.
- **Release check.** Reproduce both crane wind exports. Match the spring fields and route samples to the archive, compare autumn and spring dates for the same tag, and restore the two-date link at desktop and phone widths.

## v2.0 — Open the live Java demo from a portfolio link

- Give the two-bird replay a short launch link with the live timeline open. Provide a second entry to the virtual-thread and platform-thread scheduling experiment. Save open diagnostics panels in comparison links alongside both replay times.
- **Release check.** Open the demo at desktop and phone widths, run one bird and compare both scheduling executors, and reopen a shared pair at its saved times and panels. Check existing comparison links and both packaged Java writer modes.

## v2.1 — Play each bird from its live frame timeline

- Put play and pause controls in the two timeline lanes so visitors can run each Java replay beside its frame marks on a phone. Keep the lane controls in sync with the corresponding map and writer state.
- **Release check.** Play one bird from the timeline and pause it while the capture is frozen. Check keyboard and touch, writer release and resume, shared commands, and restoration at exact saved times.

## v2.2 — Trace Java threads and frames in the scheduling experiment

- Capture the Java thread ID and both clocks for each frame generated by the scheduling experiment. Plot the five frames per bird on the same time axis and label each task with its thread ID.
- **Release check.** Verify thread reuse and frame timing with one, two, and three platform workers. Match the plotted dots to the JVM timings at desktop and phone widths.

## v2.3 — Compare scheduling across the autumn stork archive

- Add a 15-stork workload spanning the four Autumn 2018 cohorts. Plot each task’s wait alongside its five generated frames and use the same elapsed scale on both executor charts.
- **Release check.** Match the selected tracks to the catalogue in both executors. Run the full workload with one and three platform workers, verify queue waits and thread reuse, and check both chart layouts.

## v2.4 — Inspect task states at a shared time

- Add a shared time slider for completed writer comparisons. Show both executors’ task counts beside the slider and mark the selected instant and task state on each stork’s timeline.
- **Release check.** Match the counts and states at the start, end, and a point within the run to the Java report. Check keyboard, mouse, and touch input for the shared cursor.

## v2.5 — Share a reproducible scheduling setup

- Save the workload and platform worker count in comparison links. Provide direct portfolio links to the 15-stork trial with one and three workers. Let the recipient start a fresh measurement.
- **Release check.** Reopen a shared comparison with the same scheduling settings and both replay times. Verify older links and invalid options, and check that browser history restores a setup during an in-flight trial.

## v2.6 — Open recorded Java scheduling runs offline

- Capture the 15-stork workload with one and three platform workers. Bundle both measurements and the atlas’s interactive chart into a single HTML file with source and JVM provenance.
- **Release check.** Open the file from disk with networking disabled at desktop and phone widths. Match the frame dots and selected task states to the captured JVM data. Verify that the packaged atlas serves the same file.

## v2.7 — Download the tested scheduling report from GitHub Actions

- Add a separate HTML report download to manual **Replay container** runs. Extract it from the tested Java jar and include a SHA-256 checksum alongside it.
- **Release check.** Verify the extracted report against the jar and the frontend build. Confirm that a manual GitHub run uploads both downloads after both writer modes pass their smoke checks.

## v2.8 — See day and night on a journey replay

- Shade the night side of Earth from the journey’s UTC replay clock. Draw the layer beneath the routes on the map and globe. Label the light at the selected bird’s usable position and save the layer in journey links. [NOAA solar position equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF)
- **Release check.** Verify the night geometry across the date line and both solstices. Compare a night fix and a daylight fix, seek between them in the same Java replay, and reopen the layer from a shared link. Verify the GPS gap label on desktop and phone.

## v2.9 — Compare daylight across two replay clocks

- Enable day and night on both maps in side-by-side replay. Give the shared map a choice of shading clock and show each bird’s own reading, with both UTC times. Save the choice alongside both replay times in comparison links.
- **Release check.** Switch the shared background between a night and daylight fix, seek the other bird, and match both readings to their clocks. Restore the shared link and check the same tag across two seasons on desktop and phone.

## v2.10 — Find recorded night fixes

- Classify recorded fixes in Java using the map’s UTC-minute solar calculation. Compare the daily share of night fixes for two archived journeys. Open a day’s first nighttime fix on the shaded replay and preserve the chart choice in shared links.
- **Release check.** Match Java’s daily totals and first night fixes to the archived coordinates and browser calculation. Check days without nighttime fixes, gaps, parallel requests, and the exact replay seek at desktop and phone widths.

## v2.11 — Play the Java scheduling timeline

- Play the measured schedule at half speed in the live comparison and the offline report. Fill frame dots and count frames for each executor as the shared cursor reaches its Java timestamps. Pause with the button or the elapsed-time slider.
- **Release check.** Match the task states and frame counts to a fresh 15-stork trial and both bundled runs. Verify pause, seek, and restart on desktop and phone, and confirm that Linus B’s live Java stream keeps playing while the chart runs.

## v2.12 — Share a view of the recorded Java experiment

- Put the measurement method, capture revision, and public references inside the standalone report. On a hosted copy, let visitors copy a link to the selected recorded run and elapsed time.
- **Release check.** Open the HTML offline and serve the same file from a static site path. Open a copied link in a fresh browser context and match its clock, worker count, and frame totals to the Java capture.

## v2.13 — Draw GPS altitude along the route

- Colour the route on the map and globe by the mean of consecutive GPS altitude readings. Keep individual fixes available for inspection. Draw completed segments solid and later segments dashed using each bird’s replay clock.
- Place the layer controls below the map so the toolbar leaves the route visible on narrow screens.
- **Release check.** Match each line to the Java track and leave the altitude layer open across gaps and missing heights. Test independent seeks on the shared map, saved altitude links, and the fix inspector on desktop and phone.

## v2.14 — Follow six ospreys in autumn 2009

- Import the six Europe-to-Africa tracks for August through November 2009 from the pinned Dryad study. Preserve the GPS altitude readings and feature Osprey 94757 on the Atlantic coast.
- **Release check.** Reproduce all three osprey exports. Match the new coordinates, altitudes, and counts to Java responses. Open the featured replay and compare Osprey 74991’s 2008 and 2009 tracks with both clocks saved.

## v2.15 — Compare winds on the 2009 osprey routes

- Bundle daily NOAA wind fields for all six Autumn 2009 tracks. Enable wind overlays, charts, stopover readings and Java frame samples. Compare the winds at one model grid point for Osprey 74991 on two autumn dates.
- **Release check.** Reproduce all 122 fields and match route and stopover samples against the exported vectors. Verify that the two replay dates keep independent readings and that a shared link restores both clocks.

## v2.16 — Compare where journeys cross a latitude

- Use Java to find the first northbound or southbound crossing at four reference latitudes. Compare the longitudes on one scale and open both replays at their respective crossing times.
- **Release check.** Match crossing times and longitudes to the archived fixes. Leave the Mediterranean crossing open for Osprey 74991 in both years. Test both directions, shared links and independent replay clocks on desktop and phone.

## v2.17 — Open shared replays directly in the comparison

- Give saved paired replays and the Java demo a focused comparison view that starts one Java stream per selected bird. Link back to the full atlas and keep saved clocks, charts and diagnostic panels in existing URLs.
- **Release check.** Open two shared replays in one browser against the packaged server. Confirm four active streams and that both tabs can send commands while the streams are open. Check saved times, links to individual fixes, history navigation, and desktop and phone layouts.

## v2.18 — Resume two routes from their current positions

- Add **Resume both** to paired replay. Java reads each session’s current position at the same monotonic instant and continues each clock to its own route end. The stream diagnostics show both deliveries for the command.
- **Release check.** Open a comparison at two saved crossing times, resume and pause both, then resume from the new timestamps. Confirm that a finished bird stays at its last fix while its partner keeps playing. Check both stream writer modes and the 320-pixel controls.

## v2.19 — Compare and replay the time between crossings

- Compare elapsed time between adjacent, chronologically ordered crossings for both birds. Plot the durations on one scale. **Play both legs** opens the shared map and follows both birds while Java runs each clock to its own next crossing.
- **Release check.** Match the 24.5° N to 10° N durations to both osprey archives. Check each final Java frame, a second leg play in the same sessions, saved opening times, and rejected out-of-range playback windows. Verify both writer modes on desktop and phone.

## v2.20 — Show selected crossings and leg progress on the map

- Draw latitude guides at the selected crossing or both ends of a leg. Show each bird’s elapsed progress from its own Java clock and save the guides in comparison links.
- **Release check.** Match the guide geometry on the map and globe to the selected latitudes. Confirm that each progress bar reaches 100% at its own end frame, and that a shared link restores the guides and paused times. Check phone width, changed selections, and invalid saved latitudes.

## v2.21 — Compare latitude crossings across a whole season

- Bring all track groups for a season into one UTC crossing timeline. Java runs one analysis task per group and combines the results with `CompletableFuture`. Requests for the same season and direction share the analysis.
- **Release check.** Match all autumn 2018 crossing samples to the stork archives. Verify the eight southbound 38° N samples, another latitude with no samples, direction changes, and two replays at their individual crossing times on desktop and phone.

## v2.22 — Map a whole season’s crossing positions

- Show the selected season and latitude on the atlas basemap using the crossing longitudes returned by Java. Keep the map and timeline selections in sync, and offer a list when points overlap.
- **Release check.** Match all eight autumn 2018 points at 38° N to Java’s samples. Select overlapping points by mouse and touch and reopen the resulting pair at its saved times. Check map refitting, latitude changes, and timeline selection when the map is unavailable.

## v2.23 — Compare crossings at custom latitudes

- Use a custom latitude in the pair chart and season map, including the equator and southern latitudes. Java applies the existing sampling rule. A paired link saves the custom latitude, map guide, and both replay times.
- **Release check.** Match Ana and Paqe’s equator and 2° S samples to their GPS fixes. Compare directional results, exercise invalid and empty selections, and verify saved map guides and the reference charts on desktop and phone.

## v2.24 — Replay migration legs between custom latitudes

- Let the custom latitude form specify both ends of a leg. Keep the two boundaries in the chosen direction, display both durations, and let Java stop the two replays at their respective finish times. Reuse the same season profiles for the two map views.
- **Release check.** Compare Ana and Paqe from the equator to 2° S. Verify the two finish frames and guides, reject a reversed leg, switch direction and back, and reopen the shared comparison on desktop and phone.

## v2.25 — Set a shared replay speed

- Set the pace before playing a leg or while both clocks are running. Java updates both clocks at one monotonic timestamp and keeps each clock’s finish and play state. The stream diagnostics show when each session reports the new pace, and comparison links carry the selected speed.
- **Release check.** Start Ana and Paqe at 3 h/s and switch to 6 h/s mid-leg. Confirm both stream revisions and exact finish times, then reopen the saved pace and paused starts on desktop and phone.

## v2.26 — Compare distance and GPS coverage between crossings

- Add sampled route distance and GPS coverage to each paired leg. Java clips segment endpoints to the crossing coordinates and excludes gaps over six hours. The chart can switch metrics using the same crossing response, and comparison links save the selection.
- **Release check.** Match the route distances for Ana and Paqe to the archived fixes. Verify that an osprey leg with gaps fills less than half its coverage bar, and that the distance view can still start a bounded replay on desktop and phone.

## v2.27 — Show GPS gaps during leg replay

- Return the exact gap intervals alongside leg distance and coverage. Mark them on aligned timelines under the shared map, show where each Java replay clock is, and list gap boundaries in UTC.
- **Release check.** Verify both osprey gap lists against the archive, open a saved replay inside a gap, and watch both clocks reach their exact finish times on desktop and phone. Check that a gap boundary fix remains available and that Ana and Paqe’s fully covered legs show no gap bands.

## v2.28 — Open the GPS fixes on either side of a gap

- Let the gap list open either recorded fix on the shared map and globe. Use one paired Java seek to pause both clocks at the matching elapsed time. Cap each clock at its own leg finish and frame the chosen fix after both streams confirm the seek.
- **Release check.** Open the first and last gaps in the 2008 osprey leg. Check the selected fix when the 2009 position is unavailable, then check the 2009 clock at its finish. Save and reopen the paused times on desktop and phone.

## v2.29 — Continue migration legs from paused fixes

- Add **Resume legs** to the paired leg timeline. Wait for both Java streams to confirm the paused positions, then play from those times through each finish crossing. A finished leg stays at its boundary.
- **Release check.** Delay either stream after a gap seek and confirm that continuation waits for the other. Pause and resume within both legs, then reopen a saved near-finish comparison and verify that only the unfinished leg advances.

## v2.30 — Show sampled distance during leg replay

- Use Java’s clipped segments to report cumulative leg distance. Show kilometres covered alongside each elapsed timeline, using a shared distance scale and the confirmed time from each replay stream.
- **Release check.** Follow the 2008 osprey before, during, and after its first long gap. Check that the clock advances during the gap while the distance stays flat. Replay Ana and Paqe from their start crossings to both sampled distance totals.

## v2.31 — Highlight sampled legs on the map and globe

- Clip each sampled route to the chosen crossing coordinates and draw progress from the confirmed clocks. Keep the full routes as faint context and add a control to frame both legs.
- **Release check.** Compare visible route endpoints to Java’s crossing coordinates, verify progress on the map and globe during replay, and check that the highlight stays split at the osprey GPS gap. Reopen a single crossing to verify the whole-route view.

## v2.32 — Highlight legs on the individual replay maps

- Keep the selected crossing and the paired leg timeline when switching between shared and separate maps. Each individual map can frame its leg and choose its projection. Preserve the leg and layout in comparison links.
- **Release check.** Switch Ana and Paqe from the shared map to individual maps. Open one globe, resume both legs, and return to the shared map while the clocks run. Reopen the split link and inspect a GPS gap fix in its own map.

## v2.33 — Compare separate leg maps at the same scale

- Fit each leg in its own view, then bring both to the wider fit’s ground scale. Measure metres per pixel near each viewport centre so the control also works with different projections.
- **Release check.** Match the stork and osprey legs on desktop and phone with a globe beside a flat map. Check that both complete legs stay visible and that fitting the cameras leaves the Java replay clocks where they are.

## v2.34 — Share a matched-scale leg comparison

- Save the matched view and each projection with a separate-map leg comparison. Fit the two routes after the maps load, using the reader’s viewport and saved replay times.
- **Release check.** Open a matched map and globe link from desktop on a phone and from a phone on desktop. Verify the two paused times, both complete routes, the common ground scale, and browser history.

## v2.35 — Download paired leg summaries

- Export one row per track with the start and finish crossings, elapsed time, sampled distance, observed time, GPS coverage, and gap count. Use Java’s measurements from the crossing chart and offer the same download during leg replay.
- **Release check.** Compare the stork and osprey files with the Java crossing responses. Download the stork comparison from the chart and again after both replays finish. Check desktop and phone.

## v2.36 — Print a paired leg comparison

- Build a one-page report with both routes, their UTC crossings, and Java’s leg measurements. Clip the maps to the archived samples and draw them at a common approximate scale with GPS gaps visible.
- **Release check.** Open the preview from the chart and during replay. Save A4 and Letter PDFs and verify that each contains both maps, both sets of readings, and the sampling notes.

## v2.37 — Rank migration legs across a season

- Reuse Java’s parallel cohort workers and crossing measurements for the season-wide distance and coverage rankings. Return compact totals and let readers replay two ranked legs at their own bounds.
- **Release check.** Compare the 40° N to 38° N autumn stork ranking and the preset osprey rankings with the API. Switch metrics with two selected tracks and replay Ana and Paqe from the equator to 2° S. Verify the original crossing map and missing or failed leg results.

## v2.38 — Share a season leg ranking

- Add a link from the ranking controls that opens the season panel with the same season, direction, leg, and ranking metric. Save the preset interval or custom bounds and keep the comparison’s two birds as context.
- **Release check.** Copy preset and custom ranking links, open them at desktop and phone widths, and navigate between saved rankings using browser history. Check a northbound leg through the equator and malformed links.

## v2.39 — Download a season leg ranking

- Export each measured track with its rank, season, metric, interval, crossings, and leg readings. Use the current ranking order and preserve the measurements from Java.
- **Release check.** Compare both autumn 2018 CSVs with the season API. Download after selecting replay tracks and reopening a shared link. Check single-row rankings and desktop and phone downloads.

## v2.40 — Map the measured legs across a season

- Load one interval on demand through Java’s cohort workers. Draw separate sampled segments, crossing markers, and selected gap fixes on the season map.
- **Release check.** Compare the eight autumn stork routes and the 2008 osprey gap boundaries with the Java analysis. Check selection, interval changes, fit, and recovery from a failed route request at desktop and phone widths.

## v2.41 — Select season routes and inspect GPS gaps

- Use one two-bird selection for the map, ranking, and replay. Offer a chooser where routes overlap.
- Show the two UTC fixes and elapsed duration for a selected GPS gap. Provide a gap picker and a camera fit for the two fixes.
- **Release check.** Select overlapping stork routes on desktop and phone. Inspect the 11-hour osprey gap by tapping its marker and by using the keyboard.

## v2.42 — Share a season map and inspected gap

- Let a ranking link reopen the map with the selected routes in their original order and the saved gap inspector. Check the saved choices against the requested leg and its Java route segments.
- **Release check.** Copy an osprey map with two selected routes and an inspected gap. Reopen it at desktop and phone widths, traverse browser history, and check the behaviour of stale choices and links copied with the map closed.

## v2.43 — Compare GPS coverage on the season map

- Colour each sampled route using its whole-leg GPS coverage. Add a four-band key and matching ranking swatches, and keep the gap markers and route selection readable.
- **Release check.** Match all eight autumn stork colours to Java’s measurements. Check the camera and geometry while switching the overlay and ranking order, then reopen a shared coverage map on desktop and phone.

## v2.44 — Filter the season map by GPS coverage

- Add a coverage cutoff and a live count of matching routes using each measured leg’s unrounded GPS coverage. Keep the ranking and paired replay selection available at every cutoff. Share the cutoff with the map and fit the camera to the matching routes on demand.
- **Release check.** Check all eight autumn stork routes at 0%, six at 75%, and one at 100%. Verify the empty state with the osprey routes and restore both with **Clear coverage filter**.

## v2.45 — Inspect measurements beside the season map

- Show the same GPS coverage and sampled distance as the season ranking when a reader clicks or taps a route. Add a keyboard-accessible picker that follows the coverage cutoff and can inspect another bird while two routes are selected for replay.
- **Release check.** Match the readings to Java on an osprey leg and overlapping autumn stork routes. Confirm that the cutoff hides the inspected route and its readings together.

## v2.46 — Compare sampled distance and GPS coverage

- Plot each available distance against the unrounded GPS coverage for the same leg. Keep the points fixed when changing the ranking metric or coverage cutoff. Use the same two-bird replay selection across the chart, ranking, and map.
- **Release check.** Match all eight autumn stork points to Java’s measurements. Select nearby points by touch, start an Ana and Paqe replay from keyboard selections, and distinguish unavailable distance from a measured zero.

## v2.47 — Compare coverage across latitude legs

- Add a season heatmap with one row per bird and one column per leg. Use the map’s coverage bands and label missing legs and measured zeroes. Keep bird names visible during horizontal scrolling.
- Open a ranking from a column heading or select a bird by choosing its cell. Reuse the same bird selection across the ranking, map, scatterplot, and replay controls.
- **Release check.** Compare the autumn 2009 osprey table with Java’s measurements. Open an empty autumn stork column, check a northbound custom leg, and choose two birds from the same column on a narrow screen.

## v2.48 — Export the season coverage heatmap

- Download a long-format CSV with one row per bird and latitude leg. Include known crossing fixes, measurement status, observed time, sampled distance, GPS coverage, and gap count.
- **Release check.** Download the autumn 2009 osprey heatmap and compare all 18 rows with Java’s measurements. Compare files downloaded with different active legs, replay selections, ranking metrics, and map cutoffs. Verify a northbound custom leg and a measured zero.

## v2.49 — Summarise coverage bands by latitude leg

- Add a proportional bar and exact counts to each heatmap column. Use the four map coverage bands and a fifth segment for birds without a measured leg.
- **Release check.** Match every bar and count to Java’s autumn osprey readings. Include a column with every leg missing and a fixture with measured zero coverage, and check the scrollable table on a phone.

## v2.50 — Highlight a coverage band in the season heatmap

- Let readers choose a legend entry to outline its cells across all latitude legs. Show the match count and emphasise the corresponding count tile in each column.
- **Release check.** Highlight measured bands and missing legs on desktop and phone. Use the keyboard to clear a highlight, then check an empty band and a measured zero.

## v2.51 — Share an open heatmap and highlighted band

- Capture the open heatmap in **Share season ranking**, including the highlighted band when selected. Restore the heatmap alongside saved map selections, GPS gap details, and the coverage cutoff.
- **Release check.** Reopen links for a highlighted band and for the full-colour heatmap. Check that the saved leg is visible on a phone. Traverse browser history, check links with older or invalid values, and reopen an all-missing northbound custom leg.

## v2.52 — Compare coverage distributions between seasons

- Compare two seasons on the same reference or custom latitude legs. Show proportional bars, exact counts, and the measured birds out of each season’s total.
- Load the second season on demand through Java’s season analysis. Match the exact latitude endpoints in the returned profiles, and retry a failed comparison independently.
- **Release check.** Compare autumn 2009 and 2008 ospreys, switch to a season with missing measurements, and check a custom northbound interval on desktop and phone.

## v2.53 — Share a season coverage comparison

- Save the chosen comparison season in **Share season ranking** while the comparison panel is open. Restore the two seasons with the saved direction and latitude settings alongside any saved map or heatmap.
- **Release check.** Copy and reopen the osprey comparison on desktop and phone. Traverse browser history, check duplicate or retired season IDs, and reopen a custom northbound leg.

## v2.54 — Export the season coverage comparison

- Export the side-by-side comparison as a CSV with two rows per latitude leg. Include season and species names, exact latitude bounds, direction, totals, and each coverage band count.
- **Release check.** Download the autumn osprey comparison on desktop and phone and match all six rows to Java’s readings. Check a custom northbound leg, a matched leg with zero measured birds, and an unavailable interval.

## v2.55 — Show coverage changes in percentage points

- Plot signed changes for all five coverage bands on each leg. Subtract the primary season’s share from the comparison season’s share using each season’s own total bird count.
- **Release check.** Match signed values and bar widths to the autumn osprey counts. Check equal shares, an unavailable interval, and switching seasons with the change view open on desktop and phone.

## v2.56 — Export coverage changes as CSV

- Export one row per latitude leg and coverage band. Include both season identities, their bird totals and band counts, their shares, and the signed percentage-point change.
- **Release check.** Compare all 15 osprey rows with Java’s readings. Verify custom northbound bounds, a zero change, and an unavailable interval. Check both CSV controls in the change view on desktop and phone.

## v2.57 — Share the percentage-point chart

- Save the percentage-point view with an open season coverage comparison. Restore its chart and changes CSV alongside any saved heatmap and leg map.
- **Release check.** Copy chart and count links, use Back and Forward, and check an unfamiliar view value. Reopen a combined map and heatmap link and a custom northbound chart on desktop and phone.

## v2.58 — Open ranked legs from the change chart

- Link each percentage-point chart card to the primary season’s ranking and open the route map for measured legs. Move keyboard focus to the destination and mark the active chart card.
- **Release check.** Open a different leg from the chart on desktop and phone, verify the map bounds and shared link, and check a leg with zero measured routes.

## v2.59 — Compare two seasons on a shared map

- Draw both seasons’ sampled routes for the active latitude leg on one map. Distinguish seasons by colour and line pattern, preserve gaps, and let visitors show either season and fit the visible routes.
- **Release check.** Open the 24.5° N to 10° N osprey comparison on desktop and phone. Check both route sets against Java’s responses, switch latitude legs, and retry one failed season independently.

## v2.60 — Share the comparison map

- Save an open comparison map with its seasons, latitude leg and direction. Restore it alongside any saved ranking map, coverage heatmap or percentage-point chart.
- **Release check.** Copy the osprey comparison map link on desktop and phone. Reopen it, use Back and Forward, and check a custom northbound leg and a link with an unfamiliar season.

## v2.61 — Inspect birds on the comparison map

- Highlight one route from either season and show the matching Java leg measurements. Include the season in the picker and in the choices where routes overlap.
- **Release check.** Inspect Osprey 74991 in both 2008 and 2009 on desktop and phone. Match the values to Java’s readings and check selection where routes overlap and after hiding a season or switching legs.

## v2.62 — Inspect GPS gaps on the comparison map

- Show the gap fixes for the inspected bird. Select a marker or use the gap picker to see the two UTC timestamps and fit those points on the map.
- **Release check.** Open the 11-hour gap for Osprey 74991 in autumn 2008 on desktop and phone. Match both fixes to Java’s GPS samples. Change the bird, leg and season visibility, and check a route with continuous GPS coverage.

## v2.63 — Share an inspected comparison route and gap

- Save the bird and open GPS gap on the comparison map. Restore a valid route and its gap for the saved leg, including in links that also open the ranking map.
- **Release check.** Copy both route-only and gap links on desktop and phone. Check the saved UTC fixes, Back and Forward, a stale gap, and a temporary error loading a season’s routes.

## v2.64 — Compare two selected routes

- Show both routes’ Java measurements for the same leg. Highlight both tracks with swatches that match their table columns, including when both birds come from one season.
- **Release check.** Compare Osprey 74991’s two autumn routes on desktop and phone. Match each cell to Java, swap which route is inspected, and check the result after hiding a season or changing legs.

## v2.65 — Share two selected routes

- Save the inspected route, its GPS gap and the second route in the comparison map link. Restore both table columns in order and keep a valid inspection when the second route is unavailable.
- **Release check.** Copy a pair link, reopen it on desktop and phone, swap the columns and share again. Check history navigation, duplicate or stale routes and a retry for each season.

## v2.66 — Replay compared legs from the season map

- Open the inspected route and its comparison in paired Java replay. Send one play command with each bird’s measured start and finish timestamps.
- **Release check.** Launch Osprey 74991’s 2008 and 2009 legs from a saved pair. Verify which leg stops first, the streamed finish coordinates and the paused replay link. Repeat with a custom northbound pair on desktop and phone.

## v2.67 — Return from replay to compared routes

- Capture the season ranking at launch and restore the selected leg, route order and open GPS gap when returning from paired replay.
- **Release check.** Change the season and leg while the two clocks run. Return on desktop and phone, verify both sessions close and compare the restored ranking link with the one from before playback.

## v2.68 — Carry the source comparison in shared replays

- Include the source ranking in both paired replay share options. The recipient can return to the same latitude leg, route order and open GPS gap.
- **Release check.** Copy the start and current-time links and reopen each paused. Return to both selected routes on desktop and phone, check a northbound leg, and check a replay with a mismatched source.

## v2.69 — Export the selected routes’ measurements

- Download one CSV row per selected route in table order. Include season and bird identities, crossing fixes and estimate flags, elapsed and observed time, sampled distance, coverage and gap count.
- **Release check.** Download the osprey pair on desktop and phone and match both rows to Java. Swap the columns, compare two birds from the same season, reopen a shared pair, and export a custom northbound leg.

## v2.70 — Export the selected route geometry

- Export both selected routes as GeoJSON in table order. Preserve the exact crossing coordinates, isolated fixes, and the separate segments on either side of GPS gaps.
- **Release check.** Download the osprey pair and a custom northbound pair on desktop and phone, and match all coordinates and fragment boundaries to Java. Swap the routes and reopen a saved pair to check feature order.

## v2.71 — Show changes between selected routes

- Show the signed change in GPS coverage, sampled distance, elapsed time and gap count in the comparison table. Calculate the change from Java’s full-precision readings.
- **Release check.** Compare the two osprey seasons, swap their order, and verify the signs on desktop and phone. Check a saved pair, a northbound leg, and the distinction between zero and unavailable distance.

## v2.72 — Export changes between selected routes

- Add the four unrounded changes to the second row of the comparison CSV. Use the same second-minus-first calculation as the table. Export a measured zero as `0` and leave the distance change blank when either route has zero observed time.
- **Release check.** Match the CSV to Java’s readings for the osprey pair and a northbound stork and crane pair. Check swapped routes, same-season routes, and a saved pair.

## v2.73 — Print the selected route comparison

- Print a shared north-up map from the two selected routes’ Java geometry. Keep their table order, preserve GPS gaps and isolated fixes, and include crossing times and signed measurement changes.
- **Release check.** Save a one-page A4 and Letter PDF for the osprey pair and a northbound stork and crane pair. Check swapped routes, a same-season pair, and recovery from a failed boundary load. Recheck the paired replay print preview.

## v2.74 — Reopen comparisons from the printed report

- Add a clickable atlas link to the preview and PDF. Use the existing season-sharing URL and capture the displayed route order, latitude leg and open GPS gap when the report opens.
- **Release check.** Follow the destination stored in an A4 and Letter PDF to recover the same table. Check swapped routes, two routes from the same season, a custom northbound leg and an open GPS gap.

## v2.75 — Compare GPS gap timing across two routes

- Put both routes on one elapsed-time scale below the comparison table. Use the exact breaks in the Java geometry and show the UTC fixes when a band or its menu entry is selected.
- **Release check.** Match band positions and widths to Java at desktop and phone widths. Check the shorter finish on a northbound pair, swapped and same-season routes, and a pair with zero gaps.

## v2.76 — Export the selected routes’ GPS gaps

- Download one row per gap from the timeline, grouped in table order and chronological within each route. Include exact UTC timestamps, the start crossing, elapsed offsets and duration in milliseconds. Keep the headers for a pair with zero gaps.
- **Release check.** Compare the downloaded rows with Java’s route segments for the osprey pair and a custom northbound pair. Check swapped routes, a same-season pair and a gap-free pair.

## v2.77 — Highlight overlapping GPS gaps

- Mark the intervals when both routes are in a GPS gap at the same elapsed time. Use each route’s start crossing as zero and show the total overlap and individual ranges.
- **Release check.** Match the rendered overlaps to Java’s gap boundaries on desktop and phone. Check touching endpoints, swapped and same-season routes, the shorter northbound route’s finish, and a gap-free pair.

## v2.78 — Export GPS gap overlaps

- Download one row per shared elapsed interval with exact offsets and duration in milliseconds. Add the UTC window for each route using its own start crossing and follow the table order for the first and second route columns.
- **Release check.** Match the downloaded intervals to Java on desktop and phone, swap the routes, and check a same-season pair, a custom northbound leg and a header-only export.

## v2.79 — Inspect both UTC windows from the overlap timeline

- Select an overlap band or list entry to show its UTC window for each route in table order. Use the same time conversion as the overlap CSV.
- **Release check.** Match the four UTC timestamps to Java-based intervals, select the same range from the band and list, and check keyboard and phone controls, swapped and same-season pairs, and a northbound pair.

## v2.80 — Share a selected GPS gap overlap

- Save both exact elapsed endpoints in the comparison link and restore the UTC windows when the loaded routes contain that interval. Carry the same selection in the PDF and paired replay source links.
- **Release check.** Copy and reopen a selection at desktop and phone widths. Check swapped and same-season routes, a northbound pair, malformed or stale endpoints, and retrying either route request.

## v2.81 — Replay from a selected GPS gap overlap

- Start both Java replays with one paired command using each route’s UTC overlap start and original finish crossing. Keep the full leg in the progress view.
- **Release check.** Match both start times and finish limits to Java, verify the shorter northbound leg stops first, and check that a shared replay opens paused at the overlap. Return to the selected overlap and map gap on desktop and phone.

This milestone closes the current development scope. Public launch follows the [deployment guide](DEPLOYMENT.md).

## Frontend and deployment

Use **React, TypeScript, Vite, and MapLibre GL JS**. React handles the timeline, filters, and bird inspector. MapLibre handles the basemap, trails, and moving markers with GeoJSON layers. Update the map layers directly between frames so the React interface only renders when its visible state changes. [Vite guide](https://vite.dev/guide/) · [MapLibre route animation example](https://maplibre.org/maplibre-gl-js/docs/examples/animate-a-point-along-a-route/)

Open on a full-width map framed around the selected migration corridor. Put the timeline below it and the bird inspector alongside it on wide screens. Keep study and basemap attribution visible. Vite builds the frontend as static assets that Spring Boot serves alongside the Java API. The first deployment can run as one container with the curated data bundled. Choose a hosting service with streaming support when v0.3 needs it. [Spring Boot static content documentation](https://docs.spring.io/spring-boot/reference/web/servlet.html#web.servlet.spring-mvc.static-content)

## Future expansions

| Expansion | What it adds |
| --- | --- |
| Better graphics | Explore height above terrain when a dataset supplies a compatible vertical reference. [MapLibre graphics capabilities](https://maplibre.org/projects/gl-js/) |
| More birds | Add study regions or seasons for cranes, storks, and ospreys once suitable GPS archives are available. Keep filters and citations specific to each study. |
| Environmental context | Explore additional model variables with sampling rules tied to each variable's resolution. |
| Larger archives | Add repeatable batch imports and evaluate a spatial database or vector tiles when track density or query measurements justify them. Use profiling to decide which path to optimise. |

## Keeping the plan current

Update this roadmap when a milestone's scope or acceptance checks change. Add a dated entry to the [development log](DEVELOPMENT_LOG.md) after a shipped milestone, a decision that changes the design, or an experiment with a result worth keeping. Link relevant commits, pull requests, screenshots, or benchmark outputs in the log as they become available.
