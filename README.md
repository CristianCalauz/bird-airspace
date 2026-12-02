# Bird Airspace

Bird Airspace replays historical bird migrations in the browser. Follow 20 white storks across two flyways, twelve ospreys from Europe to West and Central Africa, and three common cranes from Lithuania through western Europe. Choose a group under **Tracks**, scrub the timeline, and use **Compare journeys** to compare cumulative distance, daily movement, regional winds, or GPS altitude by calendar date or days since each bird's first fix. Switch between **Map** and **Globe** to see the same replay at corridor or world scale. **Track overlap** shows where birds in the selected season recorded fixes. Turn on **Wind** to see the regional field for the replay date or open **Wind during stay** to see daily wind changes at a possible stopover. **Share journey** copies a link to the current bird and replay time.

Choose **Day and night** on the journey map or globe to shade the night side of Earth at the replay’s UTC minute. The map labels daylight or night at the selected bird’s usable position. **Share journey** saves the layer and replay time. The approximation uses a geometric horizon. [Linus B before dawn](http://localhost:8080/?cohort=first&bird=linus-b&at=2018-07-30T02%3A00%3A41.000Z&layer=daylight) · [Linus B at Gibraltar in daylight](http://localhost:8080/?cohort=first&bird=linus-b&at=2018-09-12T14%3A00%3A32.000Z&layer=daylight) · [NOAA solar position equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF)

Choose **Show day and night** in side-by-side replay to shade each map from its bird’s own UTC clock. With **Show both birds on one map** on, **Night shading follows** selects the clock for the shared background. The two readings below the map still use each bird’s own time. **Share comparison** saves the shading choice, and **Use both current replay times** saves each timestamp. [Compare Linus B at night and Crane 15015 in daylight](http://localhost:8080/?left=first%2Flinus-b&right=crane-spring-2017%2Fcrane-15015&chart=distance&align=elapsed&view=streams&layer=daylight&layout=shared&daylightFrom=right&leftAt=2018-07-30T02%3A00%3A41.000Z&rightAt=2017-03-01T12%3A00%3A35.000Z#paired-replay)

Choose **Night fixes** under **Compare journeys** to plot the percentage of each UTC day’s recorded fixes that Java classifies as night. Open **Daily night fixes** for the counts and **Replay night fix** to jump to that day’s first nighttime reading with the shading on. The counts reflect when the tags reported. [Compare night fixes for Linus B and Crane 15015](http://localhost:8080/?left=first%2Flinus-b&right=crane-spring-2017%2Fcrane-15015&chart=night-fixes&align=elapsed#comparison-title)

Choose **Kosovo to Tanzania** to follow Ana and Paqe’s 2017 autumn journeys into East Africa. **South of the equator** under Featured journeys opens Paqe’s southernmost archived fix. [Paqe’s GPS fix](http://localhost:8080/?cohort=kosova-2017&bird=paqe&at=2018-01-31T11%3A00%3A06.000Z) · [Shared map of Ana and Paqe](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=distance&align=elapsed&view=paired&layout=shared&day=179#paired-replay) · [Data and licence](data/README.md#autumn-2017)

The **Wind** layer covers Ana and Paqe’s entire archived journey, including the turn of the year. In **Compare journeys**, choose **Wind speed** for daily regional conditions or **Along-track** for the wind component along the sampled direction of travel. [Compare Ana and Paqe’s winds](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=wind&align=calendar#comparison-title)

Turn on **Show historical winds** in **Side-by-side replay** so each map follows its bird’s UTC date. On the shared map, use **Wind date follows** to select the bird whose date controls the arrows. **Share comparison** saves the layer and the shared map’s wind selection. [Compare winds on Linus B and Paqe’s maps](http://localhost:8080/?left=first%2Flinus-b&right=kosova-2017%2Fpaqe&chart=wind&align=elapsed&view=paired&layer=wind&day=45#paired-replay)

Open **Atlas tour** for five starting points. Follow Linus B at Gibraltar, compare Gili and Osprey 68562 at noon on elapsed day 20, explore the stork distance matrix for 7–12 September 2018, zoom in on Linus B and Redrunner’s closest sampled positions, or watch Linus B’s Java stream advance while the crane stays paused. [Open the local Atlas tour](http://localhost:8080/#atlas-tour)

The selected bird's route is solid up to the replay position and dashed for later fixes in the archive. The highlight follows the replay on the map, globe, and side-by-side maps. Lines break where more than six hours separate GPS fixes. Zoom in to see finer Natural Earth terrain along the migration routes. [Basemap sources](data/README.md#map-and-photograph)

Turn on **Route direction** to see arrows along the selected bird’s GPS track on the map or globe. **Show route direction** adds colour-matched arrows in paired replay. Journey and comparison links save the layer. [Paqe’s southbound route](http://localhost:8080/?cohort=kosova-2017&bird=paqe&at=2018-01-31T11%3A00%3A06.000Z&layer=direction)

Turn on **GPS altitude** for cranes or ospreys to see where the tags recorded higher and lower readings. Each coloured line uses the mean of its two adjacent readings, and each dot shows one recorded fix. Solid lines mark segments the replay has reached, and dashed lines mark later segments. The legend shows each study’s vertical reference. Journey and comparison links save the layer. [Crane 15015 and Osprey 52029](http://localhost:8080/?left=crane-2016%2Fcrane-15015&right=osprey-2011%2Fosprey-52029&chart=altitude&align=elapsed&view=paired&layer=altitude&layout=shared#paired-replay)

Select a coloured point or use **Browse fixes** to inspect its UTC time and altitude. **Previous fix** and **Next fix** move through the recorded readings. **Pause at this fix** seeks that bird’s Java replay.

The Autumn 2008 osprey group follows five birds from northern Germany. Compare Osprey 74991 in Chad and Osprey 80938 in Senegal at the same UTC time on 30 November. Both positions are recorded GPS fixes. [Open the Chad and Senegal comparison](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2008%2Fosprey-80938&chart=altitude&align=calendar&view=streams&layer=altitude&layout=shared&replayAt=2008-11-30T15%3A00%3A00.000Z#paired-replay)

The Autumn 2009 group adds six osprey tracks, including three new tags. Open **An osprey on the Atlantic coast** in Featured journeys, or compare Osprey 74991’s last November fix from each season on the shared globe. [Osprey 94757 at the coast](http://localhost:8080/?cohort=osprey-2009&bird=osprey-94757&at=2009-11-30T15%3A00%3A00.000Z&layer=altitude) · [Compare Osprey 74991 across autumns](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=altitude&align=elapsed&view=streams&layer=altitude&layout=shared&leftAt=2008-11-30T15%3A00%3A00.000Z&rightAt=2009-11-22T15%3A00%3A00.000Z#paired-replay) · [Data and sampling](data/README.md#autumn-2009)

Daily winds cover August through November 2009. On the shared map, Osprey 74991’s two late-November fixes use the same 10° N, 15° E model grid point. With **Use each bird’s UTC date for readings** on, the readings show the wind Java sampled on each date. [Compare both years at the same grid point](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=along-track-wind&align=elapsed&view=streams&layer=wind&layout=shared&windFrom=right&windReadings=replays&leftAt=2008-11-30T15%3A00%3A00.000Z&rightAt=2009-11-22T15%3A00%3A00.000Z#paired-replay) · [Wind data and sampling](data/README.md#historical-wind)

Choose **Latitude crossings** in **Compare journeys** to compare where each route first reaches the same latitude, heading north or south. At 24.5° N, Java locates the southbound crossing of Osprey 74991 at 5.41° E in 2008 and 6.24° E in 2009. **Replay both** opens the shared map at the two crossing times. [Compare crossings across both autumns](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings#comparison-title) · [Sampling method](data/README.md#latitude-crossings)

In **Between crossings**, Osprey 74991 took about 7 d 6 h to go from 24.5° N to 10° N in 2008 and 6 d 1 h in 2009. **Play both legs** follows the birds on the shared map. Java starts both clocks in one command, and each stops at its own 10° N crossing. The default share link opens both replays paused at the leg starts.

Switch **Leg metric** to **Sampled distance** or **GPS coverage**. From the equator to 2° S, Ana’s fixes cover 285.1 km and Paqe’s cover 317 km. The osprey legs have about 48% GPS coverage in both years. Java clips the first and last segments at the crossings and omits segments with gaps longer than six hours. Comparison links restore the selected metric. [Compare osprey GPS coverage](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&latitude=24.5&toLatitude=10&legMetric=coverage#comparison-title)

Choose **Download leg CSV** on a **Between crossings** card or in **Leg progress**. The file contains one row for each track with both UTC crossings, their coordinates and estimated flags, elapsed time, sampled kilometres, observed time, GPS coverage, and gap count. Both controls export the full leg, so the file stays the same as you change the chart metric or play through the route. [Open the equator-to-2° S stork chart](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=latitude-crossings&latitude=0&toLatitude=-2#comparison-title)

Choose **Print leg comparison** and then **Print or save PDF** to export one page with both route maps and measurements. The maps share an approximate ground scale, mark both crossings, and leave breaks at GPS gaps. Each track includes its study and season, so the two autumns of Osprey 74991 are identifiable on paper. [Compare the two osprey legs](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&latitude=24.5&toLatitude=10#comparison-title)

The shared map and globe draw guides at the selected crossing or at both ends of a leg. Below the map, both legs use the same elapsed-time scale and the playheads track the latest times confirmed by Java. Hatched bands mark gaps longer than six hours. Expand **GPS gap times** for the UTC fixes and duration of each gap. [Open the 2008 osprey inside a GPS gap](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&latitude=24.5&toLatitude=10&view=paired&layout=shared&crossingFrom=24.5&crossingTo=10&leftAt=2008-09-17T23%3A00%3A00.000Z&rightAt=2009-09-10T10%3A57%3A58.891Z#paired-replay)

Choose **Before gap** or **After gap** to frame that GPS fix on the map. One Java command pauses both replays at the matching elapsed time from each start crossing. If one leg has already ended at that elapsed time, it pauses at its finish crossing. In **Share comparison**, select **Use both current replay times** to save the two paused positions.

Choose **Resume legs** beside the progress timelines to continue from the two confirmed paused times. Java plays each bird through its own finish crossing. A completed leg stays at its finish. [Resume the 2008 osprey after the 2009 leg has finished](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&latitude=24.5&toLatitude=10&view=paired&layout=shared&crossingFrom=24.5&crossingTo=10&leftAt=2008-09-24T07%3A00%3A00.000Z&rightAt=2009-09-16T12%3A24%3A21.337Z&speed=0.125#paired-replay)

**Sampled distance** below each timeline shows kilometres covered at the last time confirmed by Java. Both distance bars use the same kilometre scale. In the 2008 osprey example, the reading stays at 259.3 km through the first 11-hour GPS gap while elapsed time advances. [Distance sampling method](data/README.md#latitude-crossings)

On the shared map and globe, the selected leg is solid up to each confirmed replay time and dashed for the sampled route still ahead. The full migration trails remain faintly visible. Choose **Fit leg** to frame both highlighted routes. [Compare Ana and Paqe partway through the equator-to-2° S leg](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=latitude-crossings&latitude=0&toLatitude=-2&view=paired&layout=shared&crossingFrom=0&crossingTo=-2&leftAt=2017-12-26T10%3A40%3A00.000Z&rightAt=2017-12-29T10%3A10%3A00.000Z#paired-replay)

Turn off **Show both birds on one map** to see each highlighted route separately. Each map has its own **Fit leg** and projection controls. The same leg timeline, gap controls, and **Resume legs** action work in both layouts. Comparison links save the layout, crossing guides, and replay times. [Open Ana and Paqe on separate maps](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=latitude-crossings&latitude=0&toLatitude=-2&view=paired&crossingFrom=0&crossingTo=-2&leftAt=2017-12-26T10%3A40%3A00.000Z&rightAt=2017-12-29T10%3A10%3A00.000Z#paired-replay)

In the separate view, choose **Fit legs at same scale** to frame both complete legs at a common ground distance per pixel. The control measures scale near the centre of each view and works with a flat map beside a globe. You can fit them again after adjusting either camera.

After fitting the legs, **Share comparison** saves the matched view while the two scales agree. It saves each projection and fits the routes to the reader’s screen. **Use both current replay times** also saves the latest confirmed clock positions. [Open a matched globe and map of Ana and Paqe](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=latitude-crossings&latitude=0&toLatitude=-2&view=paired&crossingFrom=0&crossingTo=-2&scale=matched&leftProjection=globe&leftAt=2017-12-26T10%3A40%3A00.000Z&rightAt=2017-12-29T10%3A10%3A00.000Z#paired-replay)

Open **Crossings by season** in the latitude comparison to see when a whole season’s birds crossed the same latitude. Eight of the 15 autumn 2018 storks have a sampled southbound crossing at 38° N. Select Mirabell and Redrunner to replay crossings that Java estimates were less than four minutes apart. [Open the autumn stork comparison](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings#comparison-title)

Choose **Show crossing map** to see where those crossings sit along the selected latitude. Select a bird on the map or timeline, then choose **Replay selected crossings** once you have two. Clicking overlapping points opens a list of the birds at that location.

Set **Season view** to **Sampled distance** or **GPS coverage** to rank the season’s birds between two latitudes. Each row shows the distance, coverage, elapsed time, and GPS gap count. Eight of the 15 autumn 2018 storks have a measured leg between the custom latitudes of 40° N and 38° N. Select two rows and choose **Replay selected legs** to run both clocks from their own start crossings to their own finish crossings. [Open the autumn 2018 example](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38#comparison-title)

Choose **Share season ranking** to copy a link that opens the season panel at the selected leg, direction, and metric. Reference legs keep the preset selector on reopening, and custom legs keep their exact start and finish. [Open the autumn 2018 GPS coverage ranking](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=coverage&seasonLegFrom=40&seasonLegTo=38#season-crossings)

Open **Season coverage heatmap** to compare each bird’s GPS coverage across all available latitude legs. Each column header shows how many birds have a measured leg. Choose a header to open that leg or a coloured cell to open the leg and select its bird. A dash marks a missing leg, and a measured leg with zero coverage shows **0%**. Swipe across the table on a narrow screen to see the other legs. [Open the autumn 2009 osprey ranking](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=38&seasonLegTo=24.5#season-crossings)

The bar under each column heading shows the share of the season’s birds in each coverage band. The tiles below it give the exact counts in legend order. Gray shows birds without a measured leg.

Choose a band in the legend to outline matching cells and see how many there are across the heatmap. Choose the same band again to clear the highlight. **No measured leg** highlights the dashes, and **Under 50%** includes measured zero coverage.

With the heatmap open, **Share season ranking** captures the view and its highlighted band. The link brings the saved leg into view on a narrow screen and can reopen the leg map alongside the heatmap. [Open the autumn 2009 heatmap with 90–100% highlighted](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=38&seasonLegTo=24.5&seasonLegHeatmap=1&seasonLegHeatmapBand=90-to-100#season-crossings)

Open **Compare season coverage** and choose a second season to compare the same latitude legs and direction. Each side shows the measured bird count and its own coverage distribution. The bars use the total birds in each season, and the tiles give exact counts in legend order. Try autumn 2009 and autumn 2008 for the ospreys.

With a second season selected and the comparison open, **Share season ranking** saves both seasons and the latitude settings. [Open the autumn 2009 and 2008 osprey comparison](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=38&seasonLegTo=24.5&seasonLegCompare=osprey-autumn-2008#season-crossings)

Choose **Download comparison CSV** to export two rows per latitude leg, starting with the primary season. Each row lists the season, species, direction, latitude bounds, total and measured birds, and all five coverage counts. An unavailable interval retains the season total and leaves the measurement fields blank.

Choose **Percentage-point change** to subtract the primary season’s share from the comparison season’s share for each band and latitude leg. Each share uses that season’s total bird count. Choose the button again to return to the coverage counts.

In the change view, choose **Download changes CSV** to export each latitude leg and coverage band. The file includes both seasons’ bird counts and shares, plus the percentage-point change at full precision. An unavailable change leaves that field blank and retains any known counts and shares.

With **Percentage-point change** selected, **Share season ranking** opens the chart and its CSV control for both saved seasons. [Open the autumn 2009 and 2008 osprey changes](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=38&seasonLegTo=24.5&seasonLegCompare=osprey-autumn-2008&seasonLegCompareView=changes#season-crossings)

Choose **View leg** on a percentage-point chart card to jump to the primary season’s ranking for that interval. When the primary season has measurements for the leg, its route map opens there too. The chart marks the active latitude leg.

Choose **Show comparison map** to overlay both seasons’ routes for the active latitude leg. The solid line represents the primary season and the dashed line represents the comparison season. Use the season buttons to show or hide routes independently, and choose **Fit visible routes** to frame the ones still on the map. With the comparison map open, **Share season ranking** saves the view and the link opens with both seasons visible. [Open the 24.5° N to 10° N osprey comparison map](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1#season-crossings)

Use **Inspect comparison route** or click a route to highlight one bird and see its GPS coverage, sampled distance, elapsed time and gap count for the active leg. If several routes are close, **Nearby routes** shows the bird and season of each. Try Osprey 74991 in both years to see how the readings differ for the same leg.

Choose **Inspect GPS gaps** or select a gold gap marker on the inspected comparison route. The panel shows when the tag last reported before the gap and when it next reported, in UTC. Use **Fit gap fixes** to frame that pair or **Fit visible routes** to return to the overview.

With the comparison map open, **Share season ranking** also saves the inspected bird and any open GPS gap. The link opens with the full leg framed and the saved gap highlighted. [Open Osprey 74991’s 11-hour gap on the comparison map](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000#season-crossings)

After inspecting a route, choose a second route under **Compare with**. Both tracks are highlighted, and the table puts their GPS coverage, sampled distance, elapsed time and gap counts side by side. To inspect the other bird’s gaps, select its route on the map or in **Inspect comparison route**.

The **Change** column subtracts the first route’s readings from the second’s. GPS coverage changes use percentage points. Swapping the routes reverses the signs. A distance change requires observed time on both routes.

**GPS gaps by elapsed time** starts both routes at their own first crossing and uses the longer leg for the shared scale. Hatched bands show gaps longer than six hours. Select a band or use **Timeline gap** to see the UTC fixes on either side while keeping the two routes in the same order.

The **Both routes in a gap** lane marks where those gaps overlap on the elapsed-time scale and shows their total duration. Expand **Overlap intervals** to browse the elapsed ranges. Select a band or a list entry to see the exact UTC start and end for both routes in table order.

Choose **Download gap overlaps CSV** for one row per overlap, with exact elapsed endpoints and duration in milliseconds. The first and second route columns follow the table order. Each UTC window is calculated from that route’s own start crossing. A pair with zero overlap exports just the column headers.

Choose **Download GPS gaps CSV** in the timeline to export one row per gap in route order. Each row includes the bird and season, the UTC fixes, and the start, end and duration of the gap in milliseconds. The elapsed times are measured from that bird’s own start crossing. A pair with zero gaps produces a file with only the column headers.

Choose **Download route comparison CSV** below the table for one row per selected route in table order. The file includes each bird and season, both UTC crossings and their longitudes, the latitude bounds and direction, and the full precision of the leg measurements. The second row gives the changes relative to the first in percentage points, kilometres, milliseconds and gaps. A route with zero observed time leaves its sampled distance and the pair’s distance change blank.

Choose **Download route GeoJSON** to export both selected tracks for use in a map or GIS. Each continuous GPS segment becomes a line, and isolated fixes and the start and finish crossings become points. Features retain their route order, bird, season, and UTC times.

Choose **Print route comparison** and then **Print or save PDF** for a one-page report. The shared map marks both routes’ crossings and leaves breaks at GPS gaps. The table keeps the selected order and includes UTC crossing times, longitude, fix type, measurements and changes. **Open this comparison in the atlas** takes you back to the same leg, route order and any open GPS gap on the atlas that generated the report.

With two routes selected, **Share season ranking** saves their table order, any open map gap, and the selected overlap. The link reopens both UTC windows for that overlap. [Compare Osprey 74991’s 2008 and 2009 routes with the first overlap selected](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&crossingSeason=osprey-autumn-2009&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegCompare=osprey-autumn-2008&seasonLegCompareMap=1&seasonLegCompareTrack=osprey-2008%2Fosprey-74991&seasonLegCompareGap=osprey-2008%2Fosprey-74991%2F1221674400000&seasonLegCompareWith=osprey-2009%2Fosprey-74991&seasonLegCompareOverlap=29650458%2F69250458#season-crossings)

Choose **Replay compared legs** below the table to open the two routes on a shared replay map in column order. Java starts both clocks in one command, and each bird stops when it reaches its own finish crossing. **Share comparison** opens both birds paused at their leg starts.

Select an overlap and choose **Replay from overlap start** to start both clocks at the UTC times shown in the overlap detail. Each bird plays to its original finish crossing, and the progress bars measure the full latitude leg. **Share comparison** opens this replay paused at the two overlap start times.

Choose **Return to compared routes** in the replay panel to close both Java sessions and go back to the season comparison that launched them. The table and any open GPS gap return with the full leg in view.

Links copied from a paired leg replay also keep the source comparison. Recipients can open the replays paused and choose **Return to compared routes** to see the same table and GPS gap. [Open the paused osprey replay with its source comparison](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&align=elapsed&view=paired&seasonSource=left%3Dfirst%252Flinus-b%26right%3Dmore%252Fredrunner%26chart%3Dlatitude-crossings%26crossingSeason%3Dosprey-autumn-2008%26seasonLegMetric%3Dcoverage%26seasonLegFrom%3D24.5%26seasonLegTo%3D10%26seasonLegCompare%3Dosprey-autumn-2009%26seasonLegCompareMap%3D1%26seasonLegCompareTrack%3Dosprey-2008%252Fosprey-74991%26seasonLegCompareGap%3Dosprey-2008%252Fosprey-74991%252F1221760800000%26seasonLegCompareWith%3Dosprey-2009%252Fosprey-74991&layout=shared&focus=follow&crossingFrom=24.5&crossingTo=10&leftAt=2008-09-17T09%3A45%3A49.542Z&rightAt=2009-09-10T10%3A57%3A58.891Z#paired-replay)

Choose **Download heatmap CSV** to export one row per bird and latitude leg. Rows follow the heatmap’s bird order and latitude columns. The file includes measured and missing legs, known crossing fixes, and the full precision of the distance and coverage measurements. The **leg_status** column distinguishes missing legs from measured zero coverage.

Choose **Download season CSV** to export all measured tracks in the current ranking order. The file records rank, season, metric, track, direction, both UTC crossings, elapsed time, sampled distance, observed time, GPS coverage, and gap count. It uses the full numerical precision from the leg analysis, and row selections for replay leave the export intact. [Open the autumn 2018 distance ranking](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=distance&seasonLegFrom=40&seasonLegTo=38#season-crossings)

Choose **Show leg map** to plot every measured route in the ranking. The lines begin and end at Java’s crossing coordinates and break at gaps longer than six hours. Select up to two birds in the ranking to highlight their tracks and mark the recorded fixes on either side of each gap. **Fit season legs** returns the view to the full interval. [Open the autumn 2008 osprey ranking](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&crossingSeason=osprey-autumn-2008&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10#season-crossings)

Click or tap a route to select its bird and see its GPS coverage and sampled distance beneath the map. **Nearby routes** lists the choices where tracks overlap. Use **Inspect route** to read another visible bird’s measurements while keeping your replay selection. The pale outline follows the inspected route.

Tap a gold GPS gap marker or choose **Inspect GPS gaps** to see the duration and the UTC fixes on both sides. **Fit gap fixes** frames those two recorded positions. Pinch or use **+** and **−** to zoom.

With the leg map open, **Share season ranking** saves the selected routes and any inspected GPS gap. The reopened map fits the whole interval and highlights the saved routes and gap fixes. [Open the 11-hour osprey gap](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&crossingSeason=osprey-autumn-2008&seasonLegMetric=coverage&seasonLegFrom=24.5&seasonLegTo=10&seasonLegMap=1&seasonLegTrack=osprey-2008%2Fosprey-74991&seasonLegTrack=osprey-2008%2Fosprey-74990&seasonLegGap=osprey-2008%2Fosprey-74991%2F1221674400000#season-crossings)

Choose **Colour by GPS coverage** to compare the observed share of elapsed time over each full leg. The four bands match the swatches beside the birds in the ranking. Selected routes use thicker lines, and shared maps save the colour setting. [Open the autumn 2018 coverage map](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=coverage&seasonLegFrom=40&seasonLegTo=38&seasonLegMap=1&seasonLegColours=coverage#season-crossings)

Use **Minimum GPS coverage** to show the routes that meet a percentage of observed time. The count compares the visible routes with all measured legs. Birds below the cutoff are marked in the ranking and remain available for paired replay. **Fit season legs** frames the visible routes, and sharing the map saves the cutoff. [Open the autumn stork map at 75%](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=latitude-crossings&latitude=40&toLatitude=38&crossingSeason=autumn-2018&seasonLegMetric=coverage&seasonLegFrom=40&seasonLegTo=38&seasonLegMap=1&seasonLegColours=coverage&seasonLegMinCoverage=75#season-crossings)

The chart above the ranking plots sampled distance against GPS coverage. Select points by clicking, tapping, or using Tab and Enter. **Nearby chart points** lists birds whose points are close together. The chart, map, and ranking share the two birds used for paired replay. A dashed line marks the active map cutoff.

Enter a **Custom latitude** to check another parallel in the pair chart and season map. Use `0` for the equator and negative values for southern latitudes. Ana’s estimated equator crossing is at 37.20° E, and Paqe’s is at 38.41° E. A shared replay can save the custom latitude and both crossing times. [Compare Ana and Paqe at the equator](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=latitude-crossings&latitude=0#comparison-title)

Add a **Finish latitude** to compare a custom leg. From the equator to 2° S, Ana took about 21 h 45 min and Paqe took 22 h 56 min. **Play both legs** starts the two Java clocks together and stops each at its own finish. The season map lets you switch between the two boundaries. [Compare the equator to 2° S at 3 h/s](http://localhost:8080/?left=kosova-2017%2Fana&right=kosova-2017%2Fpaqe&chart=latitude-crossings&latitude=0&toLatitude=-2&speed=0.125#comparison-title)

Choose **Replay speed** before starting a leg or while both replays are open. **3 h/s** advances three recorded hours per real second, giving the equator example about eight seconds of playback. Java changes both rates at the same instant and keeps each clock’s current time and finish. **Share comparison** saves the pace and any selected latitude guides. Open Java stream diagnostics to see when each stream delivers the speed change.

Daily winds cover the 2008 osprey archive from August through November. Compare the regional winds at both destinations and see where the wind component points with or against each bird’s route. [Open the 2008 osprey wind comparison](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2008%2Fosprey-80938&chart=along-track-wind&align=calendar&view=streams&layer=wind&layout=shared&replayAt=2008-11-30T15%3A00%3A00.000Z#paired-replay)

Below the wind legend, **Wind near replay positions** shows the speed and downwind bearing at each bird’s nearest model grid point. The map rings match the birds’ colours. On the shared map, turn on **Use each bird’s UTC date for readings** to see the wind Java sent with each position. **Wind date follows** still controls the arrows, and **Share comparison** saves both settings. [Compare the ospreys on two dates](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2008%2Fosprey-80938&chart=along-track-wind&align=calendar&view=streams&layer=wind&layout=shared&windFrom=right&windReadings=replays&leftAt=2008-11-30T15%3A00%3A00.000Z&rightAt=2008-11-29T15%3A00%3A00.000Z#paired-replay) · [Sampling method](data/README.md#historical-wind)

Turn on **Ground speed** to colour the selected bird’s archived route by average kilometres per hour between consecutive fixes. The map leaves GPS gaps open, and the legend shows the average for the current interval. **Share journey** saves the layer. [Linus B at Gibraltar with ground speed](http://localhost:8080/?cohort=first&bird=linus-b&at=2018-09-12T14%3A00%3A32.000Z&layer=speed) · [Sampling method](data/README.md#ground-speed)

In **Compare journeys**, choose **Ground speed** to compare daily averages by calendar date or days since the first fix. The sample list gives the hours covered and opens the first contributing interval on the speed map. [Linus B and Crane 15015 at the same stage of migration](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=ground-speed&align=elapsed#comparison-title)

Turn on **Follow bird** in the main replay to move the map or globe with the selected bird at your chosen zoom. The camera holds through a GPS gap and picks up at the next usable position. Drag, use the map’s arrow keys, or fit the routes to return to manual control. **Share journey** saves the follow setting. [Open Linus B’s Gibraltar crossing with follow enabled locally](http://localhost:8080/?cohort=first&bird=linus-b&at=2018-09-12T14%3A00%3A32.000Z&follow=1)

The project pairs **React, TypeScript, and MapLibre GL JS** with **Java 25 and Spring Boot**. Java imports each group on its own virtual thread, indexes the fixes, calculates the journey analyses, and runs an independent clock for each replay session. A virtual thread handles each event stream by default. The browser renders the map, shows archived positions while connecting and previewing seeks, and respects the system’s reduced-motion setting. The bird inspector opens as a drawer on phones, and the track summary provides position details when WebGL is unavailable.

The map renderer and GPS archive download in parallel. The timeline, bird inspector, and Java replay can start while the map is loading. If the renderer can’t load, the track summary keeps the recorded positions visible.

Open **Java replay diagnostics** below the timeline to see the thread serving your stream, time to the first frame, frames received, and reconnects. The panel compares virtual writers with platform pools of 32 and 64 across eight stork, osprey, and crane replay profiles. Select an archive to see its playback coverage. [Benchmark method and results](docs/REPLAY_BENCHMARK.md#all-species-replay-results)

Open **Live Java writer pool** in the replay diagnostics or paired demo to see active and queued writer tasks for the running Java process. In platform mode the panel shows each count alongside its configured capacity. [Writer pool method](docs/REPLAY_BENCHMARK.md#live-writer-pool)

Open **GPS archive imports** inside those diagnostics to see the cohort imports on a common timeline. The bars show when each Java task opened and processed its file. The readout gives the retained fixes and birds per group, the observed virtual-thread count, and the counts of invalid rows and duplicate timestamps. [Startup timing method](docs/REPLAY_BENCHMARK.md#gps-archive-imports)

Open **Side-by-side replay** in **Compare journeys** to run the selected birds on separate maps. Each map can be played, restarted, or scrubbed independently. Use **Both replays** to seek or start both birds at the same elapsed day, or pause them together. Java applies each shared action to both sessions at one monotonic timestamp. The shared slider covers the days present in both journeys. The panel opens two Java sessions on demand and closes them when you collapse it.

Choose **Resume both** to play from each bird’s current position, including two independently saved crossing times. Java reads both clocks together and plays each journey through its own final fix. **Pause both** holds both positions for your next resume. [Try it at Osprey 74991’s 24.5° N crossings](http://localhost:8080/?left=osprey-2008%2Fosprey-74991&right=osprey-2009%2Fosprey-74991&chart=latitude-crossings&view=streams&panels=timeline&layout=shared&focus=positions&leftAt=2008-09-17T09%3A45%3A49.542Z&rightAt=2009-09-10T10%3A57%3A58.891Z#paired-replay)

Choose **Try the Java replay demo** above the main map to open Linus B and Crane 15015 with the live frame timeline expanded. Both start paused at their first GPS fixes. Play one bird to see its playback frames arrive while the other stays paused. For other pairs, turn on **Show Java stream diagnostics** to see the writer, first-frame time, playback frames, and reconnects. **Share comparison** restores the open timeline, writer pool, and scheduling panels along with the birds and selected replay view. Saved paired replays and the Java demo open directly in **Compare journeys**, with a Java replay stream for each selected bird. Choose **Open migration atlas** to browse the full atlas. [Open the local two-stream demo](http://localhost:8080/?demo=java#paired-replay)

Open **Live Java frame timeline** in the paired diagnostics to see when the browser received each stream’s frames over the last ten seconds. Use **Play** or **Pause** next to a bird’s name to control its replay from the lane. **Freeze timeline** holds the captured frames for inspection while the play controls still operate the live replays.

Turn on **Compare frame spacing** to see the interval between consecutive Java playback frames beside the interval between their browser arrivals. Both charts use the same scale. [Measurement method](docs/REPLAY_BENCHMARK.md#browser-diagnostics)

Choose **Freeze timeline**, then **Download frame trace CSV** to save both visible lanes in browser arrival order. The file includes replay times, writer modes, connection numbers, and the Java and browser intervals used in the charts. [Trace columns](docs/REPLAY_BENCHMARK.md#frame-trace-csv)

Use **Reconnect stream** on either bird to open a fresh event connection for its existing Java replay. Its clock keeps running according to its current play or pause setting. **Writer connection** is the attachment number assigned by Java for that replay. It advances for the reconnected bird while the other bird keeps its number. **Java writer wait** measures the time from Java accepting the stream request to its writer task starting. **Fresh frame in** measures the browser’s wait for a newer frame.

With a bird paused, use **Release stream** to free its Java writer. **Resume stream** requests a new writer at the same paused position. In a local two-worker platform pool you can use this to pass a worker between the two birds while **Live Java writer pool** shows the queue. [Try the writer handoff](docs/REPLAY_BENCHMARK.md#live-writer-pool)

Open **Compare Java writer scheduling** in the paired demo. Choose **3 storks** or **15 autumn storks**, then run that workload with one, two, or three platform workers. Hatching shows each task’s wait to start, the solid bar shows its time on the labelled Java thread, and each dot marks a generated frame. With one platform worker, all rows share a thread ID and their bars run in sequence. [Open the local scheduling demo](http://localhost:8080/?demo=java&panels=scheduling#paired-replay) · [Live comparison method](docs/REPLAY_BENCHMARK.md#live-writer-comparison)

After a run, choose **Play at ½ speed** or move **Elapsed time** to inspect both executors at the same instant. The table shows how many tasks are waiting, running, or finished and how many frames each executor has generated. Filled dots mark the frames generated by that point.

**Share comparison** saves the scheduling workload and worker count along with the birds and open panels. The recipient can press **Run writer comparison** to take fresh measurements with that setup. [Open 15 storks with one worker](http://localhost:8080/?demo=java&panels=scheduling&workload=season#paired-replay) · [Open 15 storks with three workers](http://localhost:8080/?demo=java&panels=scheduling&workload=season&platformWorkers=3#paired-replay)

The frontend build also produces `frontend/dist/scheduling-report.html`. Open the file directly in a browser to play or scrub two recorded Java runs offline. The report includes the measurement method and JVM provenance. On a hosted copy, **Share this view** saves the worker count and elapsed time in the link. [Download the tested report](docs/DEPLOYMENT.md#download-the-recorded-scheduling-report) · [Open the three-worker report at 600 ms in the local atlas](http://localhost:8080/scheduling-report.html?workers=3&at=600) · [Host the report](docs/DEPLOYMENT.md#host-the-recorded-scheduling-report)

With diagnostics on, use **Seek both** to measure a shared command. The **Command delivery timeline** plots when the browser decoded the HTTP response and when it decoded each stream’s updated frame. Move one bird forward a day and use **Pause both** to see the gap between the two elapsed clocks. Open **Paired command load test** to compare the recorded local trials by writer configuration. [Browser diagnostics](docs/REPLAY_BENCHMARK.md#browser-diagnostics) · [Benchmark method and raw trials](docs/REPLAY_BENCHMARK.md#paired-command-workload)

Open **Parallel season analyses** below the paired replays and choose **Run parallel analyses**. The browser requests the closest pairs, daily counts, and close-day rankings for the first bird’s season together. Each result shows whether Java scheduled the season index build, joined it in progress, or reused it after completion. Run again to see the cached requests while both replay streams continue. [Timing method](docs/REPLAY_BENCHMARK.md#season-analysis-timing)

Turn on **Highlight daily movement** to show the qualifying GPS segments on both maps. Each highlight follows its own bird’s UTC replay date. Use **Seek both** to compare the same elapsed day, then fit either highlighted route independently. **Share comparison** saves the shared slider’s day, highlights, and diagnostics. The link opens with both birds paused at that elapsed day. Day zero opens each bird’s first fix. [Open the local highlighted pair at day 20](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=movement&align=elapsed&view=streams&layer=movement&day=20#paired-replay)

After seeking either bird independently, open **Share comparison** and select **Use both current replay times**. That link saves the last confirmed Java time for each bird when the dialog opens. Each bird opens paused at its saved timestamp, and the shared slider retains its target. [Open two different replay times locally](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=movement&align=elapsed&view=streams&layer=movement&layout=shared&day=20&offset=43200000&leftAt=2018-08-20T14%3A00%3A41.000Z&rightAt=2016-09-14T14%3A09%3A34.000Z#paired-replay)

Turn on **Show ground speed** to colour both routes in the paired replays. Each readout follows its own bird’s current interval. The shared map lists both readings by bird, and **Share comparison** saves the layer and selected time. [Open the local pair with ground speed](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=ground-speed&align=elapsed&view=streams&layer=speed&day=20&offset=43200000#paired-replay)

Turn on **Show both birds on one map** to overlay the routes and watch both positions while keeping each bird’s replay controls. **Fit all routes** frames both tracks, and daily movement still follows each bird’s own UTC date. **Share comparison** saves the shared map setting. [Open the local shared map at day 20](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=movement&align=elapsed&view=streams&layer=movement&layout=shared&day=20#paired-replay)

Choose **Fit both positions** to frame the current GPS fixes or estimates. **Fit all routes** returns to the full routes. A shared link opens with the chosen framing at the saved replay time. [Open the 135 m stork close-up](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=separation&align=calendar&sample=closest&coverage=day&sampleDay=40&view=paired&layout=shared&focus=positions&replayAt=2018-09-08T14%3A00%3A00.000Z#paired-replay)

Turn on **Follow both birds** to reframe the shared map or globe when either bird nears the edge. The camera holds through GPS gaps and resumes when both positions are available. Pan, zoom, or fit the routes to take back control. **Share comparison** saves the follow setting. [Follow both storks from the close sample locally](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=separation&align=calendar&sample=closest&coverage=day&sampleDay=40&view=paired&layout=shared&focus=follow&replayAt=2018-09-08T14%3A00%3A00.000Z#paired-replay)

For two journeys with overlapping dates, turn on **Same UTC time** under **Both replays**. Select a date and use **Seek both** or **Play both**. Java starts both clocks at the selected time and ends shared playback at the last instant covered by both tracks. **Share comparison** saves the selected UTC time. The Gibraltar example opens at Linus B’s GPS fix and shows Redrunner’s estimated position at that same instant. [See both storks near Gibraltar](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=distance&align=calendar&view=streams&layout=shared&replayAt=2018-09-12T14%3A00%3A32.000Z#paired-replay)

Below the shared map, **Distance between replay positions** reports the great-circle distance in whole kilometres. A dotted line connects the markers when both positions are available, and the readout labels estimates. Each position follows its own replay date, which can differ from the other bird’s date.

Choose **Replay separation** in **Compare journeys** to see how that distance changes by elapsed day. Java samples both tracks at 24-hour intervals from their own first GPS fixes, stopping at the last whole day that both tracks cover. Select a day to see both timestamps and position sources. **Show day on shared map** opens both paused replays at those timestamps. [Gili and Osprey 68562 separation chart](http://localhost:8080/?left=eastern-2016%2Fgili&right=osprey-2011%2Fosprey-68562&chart=separation&align=elapsed#comparison-title)

Under **Daily sample**, choose **First shared position** to find the earliest time within each elapsed day when both tracks have a position. Java uses the replay’s six-hour interpolation rule. Opening a sample or sharing the paused comparison keeps its exact time within the day. [Linus B and Crane 15015 with first shared positions](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=separation&align=elapsed&sample=first-available#comparison-title)

For birds with overlapping records, choose **Calendar date** to see their separation at the same UTC instant on each plotted date. **Start of day** samples midnight UTC, or the beginning of the overlap on the first date. **First shared position** finds the earliest usable time within each date and the shared recording span. **Show time on shared map** opens both replays at that sample, and share links save the selected date. [Linus B and Redrunner on 12 September](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=separation&align=calendar&sample=first-available&coverage=day&sampleDay=44#comparison-title)

Open **GPS coverage** beneath the chart to see the two tracks’ usable windows and their overlap on a 24-hour timeline. In calendar view, the three rows start at the same midnight UTC. A window joins consecutive fixes up to six hours apart. An isolated fix appears as a short mark. Pick a shared window and open its start on the map.

The **Within-day distance** trace samples both positions at each whole hour inside a shared window and at its exact boundaries. Choose a plotted point or use **Sample time** to see the distance and whether it includes an estimate. Open the selected time on the map with **Show sample on shared map**.

Choose **Closest sampled positions** under **Daily sample** to plot the shortest of those sampled distances on each date. **Jump to closest sample** selects the lowest point across the chart. **Calendar date** compares the birds at the same instant, and the GPS coverage panel shows the hourly or boundary sample behind that result. [Closest sampled positions for Linus B and Redrunner](http://localhost:8080/?left=first%2Flinus-b&right=more%2Fredrunner&chart=separation&align=calendar&sample=closest&coverage=day&sampleDay=40#comparison-title)

Open **Closest pairs by season** in **Compare journeys** to rank all the birds in an archived season, including birds from different track groups. Choose **Bird in pair** to find one bird’s closest sampled positions to its season peers. Set either or both UTC date bounds and choose **Apply dates** to rank samples within that period. Each row shows the pair’s closest hourly or GPS-window boundary sample at a common UTC time. Open a row to see the matching chart, coverage sample, and framed map. Java builds a season’s daily sample index on demand in an executor separate from the replay writers. Requests for the same season share one `CompletableFuture` and reuse its index across birds and date ranges.

Choose **Distance matrix** to scan all pairs in one table or one bird’s comparisons in a single row. Colour bands group the unrounded distances. The ≈ mark indicates a sample that includes an estimated position, and the dash marks a pair with no shared GPS sample in the selected dates. Open any distance to see both birds on the map at that exact UTC time.

Choose **Share rankings** to copy a link that opens the panel with its season, bird, applied UTC dates, and current view. [Open Linus B’s 8 September matrix locally](http://localhost:8080/?pairSeason=autumn-2018&pairBird=first%2Flinus-b&pairFrom=2018-09-08&pairThrough=2018-09-08&pairView=matrix#season-pairs)

Open **Daily pair counts** to see how many pairs had shared samples on each UTC date. Select 1, 10, or 100 km to see how many of those pairs reached that sampled separation or less. Choose a day and open its matrix to inspect the exact samples.

Open **Rank pairs by close days** to compare how often the same pair met a distance threshold. Each row shows qualifying UTC dates out of the dates with shared samples. Open a row to replay its closest sample within the applied dates.

Choose **Show dates** on a pair to see its longest run of consecutive close days and the sample or coverage gap on every UTC date. Select any date with a shared sample to open that day’s closest positions on the map.

Choose **Share pair timeline** to save the two birds, applied filters, distance threshold, and selected date. [Open the 7 September 2018 GPS gap for Linus B and Redrunner locally](http://localhost:8080/?pairSeason=autumn-2018&pairBird=first%2Flinus-b&pairFrom=2018-09-07&pairThrough=2018-09-12&pairLeft=first%2Flinus-b&pairRight=more%2Fredrunner&pairWithinKm=1&pairDate=2018-09-07#season-pairs)

Choose **Download timeline CSV** to export every UTC date in the displayed pair’s timeline. The file includes the threshold, exact sample time, distance in kilometres, and whether either position was estimated. A gap keeps its date and leaves the sample fields blank. Java generates the download from the same season index as the chart.

**Java season analysis** shows whether the latest request started an index build, joined a running build, or reused a finished one. Change the bird or dates to see the cached ranking time alongside the original build time. [Season analysis timing](docs/REPLAY_BENCHMARK.md#season-analysis-timing)

**Share comparison** preserves an expanded **GPS coverage** panel. When the saved replay time matches a distance sample, opening the link also selects that point on the trace.

Open **GPS altitude** under a crane or osprey replay to see tag readings in metres and a cursor that follows the replay clock. **Go to peak** pauses the replay at the highest retained reading. [Altitude sources and gaps](data/README.md#gps-altitude)

## Run locally

Run the tested atlas with Java 25 using the [GitHub Actions download](docs/DEPLOYMENT.md#download-the-tested-jar).

To build from source, run these commands from the repository root with JDK 25, Maven 3.9 or later, and Node 24 on your path.

```sh
npm --prefix frontend ci
npm --prefix frontend run build
mvn -f backend/pom.xml clean package
java -jar backend/target/bird-airspace-1.0.0.jar
```

Open [localhost:8080](http://localhost:8080). The jar serves both the frontend and the Java API. The GPS tracks, daily wind fields, basemaps, and photo are bundled for offline playback.

For frontend development, run `mvn -f backend/pom.xml spring-boot:run` and `npm --prefix frontend run dev` in separate terminals. Vite proxies `/api` to the Java server.

## Run in a container

Build the image archive with Maven and Jib after building the frontend. This produces a Linux amd64 image and does not require Docker during the build.

```sh
mvn -f backend/pom.xml clean package jib:buildTar
```

Load and run the resulting image on a Docker host.

```sh
docker load --input backend/target/jib-image.tar
docker run --rm -p 8080:8080 bird-airspace:1.0.0
```

To build directly on a Docker host, use the included Dockerfile.

```sh
docker build -t bird-airspace .
docker run --rm -p 8080:8080 bird-airspace
```

The deployment needs a container host that routes HTTP traffic to the application port and passes through server-sent events. Spring Boot uses `PORT` when the host provides it and defaults to 8080. Run one replica for this release because replay sessions live in the server process.

GitHub Actions builds the deployment image and checks both Java writer modes. For the workflow and the smoke check of the published address, see the [deployment guide](docs/DEPLOYMENT.md).

## Journey links

A link uses `cohort`, `bird`, and a UTC timestamp in `at`. The browser restores the selected record and starts paused. Try [Linus B at the Strait of Gibraltar](http://localhost:8080/?cohort=first&bird=linus-b&at=2018-09-12T14%3A00%3A32.000Z) or [Gili’s first spring fix](http://localhost:8080/?cohort=eastern-2016&bird=gili&at=2016-02-06T06%3A20%3A56.000Z) when the local server is running. Links stay meaningful across server restarts because they use archive identifiers and dates.

Open [Osprey 52029 over Morocco](http://localhost:8080/?cohort=osprey-2011&bird=osprey-52029&at=2011-10-07T15%3A00%3A00.000Z) or [compare its journey with Linus B by elapsed day](http://localhost:8080/?left=first%2Flinus-b&right=osprey-2011%2Fosprey-52029&chart=distance&align=elapsed#comparison-title).

Open [Crane 15015’s first retained fix in Spain](http://localhost:8080/?cohort=crane-2016&bird=crane-15015&at=2016-11-29T06%3A30%3A34.000Z) or [compare the crane’s distance with Linus B](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=distance&align=elapsed#comparison-title).

The **Spain to Lithuania** group follows Cranes 15015 and 16121 on their spring 2017 returns. On 1 March, the two cranes were recorded minutes apart in Germany and Spain. The spring and autumn views of Crane 15015 can also run side by side, with the season in each legend and replay control. [Compare the two spring tracks](http://localhost:8080/?left=crane-spring-2017%2Fcrane-15015&right=crane-spring-2017%2Fcrane-16121&chart=movement&align=calendar&view=streams&layer=direction&layout=shared&leftAt=2017-03-01T12%3A00%3A35.000Z&rightAt=2017-03-01T12%3A03%3A23.000Z#paired-replay) · [Compare Crane 15015 across both seasons](http://localhost:8080/?left=crane-2016%2Fcrane-15015&right=crane-spring-2017%2Fcrane-15015&chart=distance&align=elapsed&view=streams&layer=direction&layout=shared&leftAt=2016-11-29T06%3A30%3A34.000Z&rightAt=2017-03-01T12%3A00%3A35.000Z#paired-replay)

Daily NOAA winds cover the full spring crane archive. Compare Crane 15015’s two seasons with the arrows following the spring date and each readout using its own Java replay frame. [Compare autumn and spring winds](http://localhost:8080/?left=crane-2016%2Fcrane-15015&right=crane-spring-2017%2Fcrane-15015&chart=along-track-wind&align=elapsed&view=streams&layer=wind&layout=shared&windFrom=right&windReadings=replays&leftAt=2016-11-29T06%3A30%3A34.000Z&rightAt=2017-03-01T12%3A00%3A35.000Z#paired-replay)

Use **Share comparison** to copy a link to the two selected birds, chart, and time alignment. The link opens directly at **Compare journeys**. With the local server running, try [Linus B and Gili’s daily wind speeds aligned by days since first fix](http://localhost:8080/?left=first%2Flinus-b&right=eastern-2016%2Fgili&chart=wind&align=elapsed#comparison-title).

A paired replay link can include UTC timestamps in both `leftAt` and `rightAt`. Each must fall within its bird’s archived recording. If either timestamp is missing or invalid, both replays use the shared target from the link.

Choose **Daily movement** to compare how far each bird moved between recorded GPS fixes on each UTC day. Open a bird’s samples to see the hours covered. **Show day on map** pauses at the first contributing fix and highlights the route segments included in that day’s total. **Fit highlighted route** brings those segments into view. The highlight follows the replay date and **Share journey** preserves it. [Linus B and Crane 15015 by days since first fix](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=movement&align=elapsed#comparison-title)

With the local server running, open [Crane 15015’s route on 28 November 2016](http://localhost:8080/?cohort=crane-2016&bird=crane-15015&at=2016-11-28T00%3A36%3A23.000Z&layer=movement).

In **Compare journeys**, the **GPS altitude** chart overlays two birds’ readings and **Show peak on map** opens the highest fix. Try [Osprey 52029 and Osprey 70107 by days since first fix](http://localhost:8080/?left=osprey-2011%2Fosprey-52029&right=osprey-2011%2Fosprey-70107&chart=altitude&align=elapsed#comparison-title).

In a mixed comparison, each card labels the source’s vertical reference. Try [Crane 15015 and Osprey 52029 by days since first fix](http://localhost:8080/?left=crane-2016%2Fcrane-15015&right=osprey-2011%2Fosprey-52029&chart=altitude&align=elapsed#comparison-title).

To compare daily regional wind along two migrations, open the [Linus B and Crane 15015 wind chart](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=wind&align=elapsed#comparison-title).

Choose **Along-track** in the **Chart** menu to see when regional wind points with or against the recorded direction of travel. Expand either bird’s samples to open a segment’s first GPS fix on the replay map. [Linus B and Crane 15015](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=along-track-wind&align=elapsed#comparison-title) · [Osprey 52029 and Crane 15015](http://localhost:8080/?left=osprey-2011%2Fosprey-52029&right=crane-2016%2Fcrane-15015&chart=along-track-wind&align=elapsed#comparison-title)

## Replay API

| Endpoint | Response |
| --- | --- |
| `GET /api/cohorts` | Track groups, season and species metadata, and birds. Seasons with GPS altitude include `altitudeReference`. |
| `GET /api/replays/writer-pool` | The current Java writer configuration, active and queued task counts, and the platform pool and queue capacities when configured. |
| `POST /api/replays/writer-comparison` | Replay five in-memory frames per stork on each executor. Optional `platformWorkers` selects one to three workers and defaults to one. The response includes task intervals, observed thread types, and replay timestamps. Returns HTTP 400 for an invalid count and 429 if a comparison is already running. |
| `GET /api/archive-imports` | The current Java process’s GPS import batch duration and each track group’s start and finish offsets, observed thread type, and import counts. |
| `GET /api/season-pairs?season=autumn-2018` | Returns the season’s bird count and ranked pairs with a usable UTC sample. Optional `bird=first/linus-b` limits the ranking and possible pair count to pairs containing that track. Unknown track keys and tracks in another season return HTTP 404. Optional `from` and `through` filters are inclusive UTC dates in `YYYY-MM-DD` form. Each result gives both track keys, the closest sampled timestamp, its day index in the pair’s full chart, kilometres, and whether it includes an estimated position. |
| `GET /api/season-pair-days?season=autumn-2018` | Reuses the season pair index and accepts the same bird and UTC date filters. Returns the number of possible pairs and a row for each date within the archive and requested range, including dates with zero shared samples. `sampledPairs` counts pairs with any usable sample. `within1Km`, `within10Km`, and `within100Km` count pairs at or below each threshold using their shortest sample that day. |
| `GET /api/season-pair-recurrence?season=autumn-2018&withinKm=10` | Accepts the same bird and UTC date filters. For each qualifying pair, `closeDays` counts the days at or below the threshold and `sampledDays` counts all days with a shared sample. `closest` is the exact sample used for the map link. Rows sort by most qualifying days, then shortest distance and earliest time. The threshold defaults to 10 km and accepts any finite number at or above zero. |
| `GET /api/season-pair-history?season=autumn-2018&left=first/linus-b&right=more/redrunner` | Takes two distinct track keys in the season and the same inclusive UTC date filters and threshold. Returns every date inside the selected archive range, with the exact daily minimum or a null sample, its threshold status, and the longest run of consecutive qualifying UTC dates. Add `format=csv` to download the daily rows with `close`, `farther`, or `gap` status. |
| `GET /api/track-coverage?season=spring-2016` | Half-degree cell origins and distinct birds with a retained fix in each cell for the selected season. Defaults to `autumn-2018`. |
| `GET /api/wind?day=2018-09-12` | Regional daily mean wind at 850 hPa on a 2.5° grid. Components are eastward and northward in metres per second. |
| `GET /api/season?cohort=…` | Season bounds, UTC timestamp range, gap threshold, and the bird catalogue. |
| `GET /api/birds/{birdId}/track?cohort=…&from=…&to=…` | Ordered GPS fixes in the inclusive interval, with `altitudeM` where recorded. Both bounds are optional UTC epoch milliseconds. |
| `GET /api/birds/{birdId}/journey?cohort=…` | Cumulative distance, observation gaps, and possible stopovers with the nearest daily wind sample when available. |
| `GET /api/birds/{birdId}/daily-movement?cohort=…` | Recorded kilometres by UTC day, first contributing fix, sampled duration in milliseconds, segment count, and gaps in day coverage. |
| `GET /api/birds/{birdId}/daily-daylight?cohort=…` | Each sampled UTC day’s first fix time, total and nighttime fix counts, first night fix time or null, and gaps in day coverage. Java evaluates the geometric horizon at the start of the replay minute. |
| `GET /api/birds/{birdId}/latitude-crossings?cohort=…&direction=southbound` | The first qualifying crossing at each of 50°, 38°, 24.5° and 10° N. Includes longitude, UTC epoch-millisecond time and whether the sample was estimated. A missing sample has `crossing: null`. Use `northbound` for the other direction or `latitude=0` for one custom latitude. Add `toLatitude=-2` to sample the finish of a southbound leg. Both latitudes must fall between −90 and 90, with up to two decimal places, and the finish must follow the start. With `includeLegs=true`, a crossing whose preceding crossing occurred earlier carries `legFromPrevious` with `km`, `observedMillis`, ordered `gaps`, and cumulative `distancePoints`. Each distance point has a UTC epoch-millisecond `time`, cumulative `km`, and `gapBefore`. |
| `GET /api/season-crossings?season=autumn-2018&direction=southbound` | Crossing profiles for the season, keyed by `cohort/birdId`. Add `includeLegs=true` for compact `legFromPrevious` summaries with `km`, `observedMillis`, and `gapCount`. Java runs one task per cohort and combines the results. Preset requests with the same options share a batch and its completed result. Custom latitudes run a fresh batch. |
| `GET /api/season-leg-routes?season=autumn-2018&latitude=40&toLatitude=38` | Measured tracks for one interval, keyed by `cohort/birdId`. Each route supplies its exact `from` and `to` crossings and ordered arrays of fixes in `segments`. Gap boundaries split the arrays. Pass `direction=northbound` for an increasing interval. |
| `GET /api/birds/{birdId}/ground-speed?cohort=…` | Start and end timestamps and average ground speed in kilometres per hour for each consecutive fix pair up to six hours apart. |
| `GET /api/birds/{birdId}/daily-ground-speed?cohort=…` | Average ground speed by UTC date, the first contributing fix, sampled duration, segment count, and gaps in daily coverage. |
| `GET /api/journey-separation?left=first/linus-b&right=crane-2016/crane-15015` | One sample per common elapsed day, including UTC timestamps, position phases, and distance in kilometres. `align=calendar` uses equal timestamps and indexes `day` from the first overlapping UTC date. `sample=first-available` picks the first shared position. `sample=closest` picks the shortest hourly or shared boundary sample, preferring the earlier time on ties. Days without a usable sample return the start of that day’s shared span and a `null` distance. |
| `GET /api/journey-coverage?left=first/linus-b&right=crane-2016/crane-15015&day=1` | Inclusive usable windows for the left track, right track, and their intersection. Endpoints are offsets in milliseconds from the start of the requested elapsed day. With `align=calendar`, `day` indexes the overlapping UTC dates and the offsets start at the selected date’s midnight. `distance=true` adds hourly and boundary samples in shared-window order. |
| `GET /api/birds/{birdId}/stopovers/{from}/wind?cohort=…` | Daily wind speeds and directions at one grid point from the stopover's first UTC day through its last. `from` is the first fix's UTC epoch millisecond timestamp. |
| `GET /api/birds/{birdId}/wind-profile?cohort=…` | Daily regional wind speed at the grid point nearest each UTC day's first GPS fix, with breaks across missing samples. |
| `GET /api/birds/{birdId}/along-track-wind?cohort=…` | Signed wind component in m/s for each sampled UTC day, with the segment’s first (`time`) and last (`to`) GPS timestamps, selection rules, and gap flags. |
| `GET /api/birds/{birdId}/altitude-profile?cohort=…` | Recorded GPS altitude points in metres with gap flags and the earliest highest reading. A bird without readings returns an empty series and `peak: null`. |
| `POST /api/replays` | Create a paused replay for an optional `cohort`, `birdId`, and UTC epoch-millisecond `time`. Optional `speed` sets the initial rate, defaulting to one recorded day per second. Returns the session ID and initial snapshot. A bird replay starts at its first fix by default and publishes only that bird's positions. With `birdId` and `includeWind: true`, snapshots and streamed frames also carry a `wind` sample when a usable position and daily vector are available. |
| `POST /api/replays/{id}/commands` | Apply `play` with an optional start `time`, `resume` from the current time through the final fix, `pause`, `seek` with `time`, or `speed` from `0.125` through `4` recorded days per second. A `play` with an explicit start can include an `until` time. Times are UTC epoch milliseconds. Returns the resulting snapshot. |
| `POST /api/replays/paired-commands` | Apply one `seek`, `play`, `resume`, `pause`, or `speed` to `left` and `right` session targets and return both snapshots. `resume` takes only the session IDs and leaves a finished replay at its final fix. `speed` takes the session IDs and one top-level rate from `0.125` through `4`. A `play` can use a top-level `until` with a common start time, or supply `time` and `until` on each independently bounded target. All bounds are UTC epoch milliseconds within the target track. Java rejects the whole request if either session is closed or missing. |
| `GET /api/replays/{id}/events` | Stream `frame` events with the clock, revision, sequence, speed, positions, writer type, and per-session `writerConnection` number. `writerWaitMs` measures the wait to start that writer. `writerElapsedMs` measures from its start to the beginning of frame assembly. Each last fix can include `altitudeM`. |
| `DELETE /api/replays/{id}/events/{connection}` | Release the specified writer connection and keep the replay session. A repeat for an older connection leaves the current writer attached. |
| `DELETE /api/replays/{id}` | End the session and close its stream. |

The `cohort` parameter defaults to `first` for the original four birds. Other stork groups are `more`, `northern-spain`, `iberia`, `eastern-2016`, and `kosova-2017`. The osprey groups are `osprey-2011` and `osprey-2008`. The common crane groups are `crane-2016` and `crane-spring-2017`. [Stork data](data/README.md#white-storks) · [Osprey data](data/README.md#ospreys) · [Crane data](data/README.md#common-cranes)

## Project notes

- [Roadmap](docs/ROADMAP.md) covers the first releases, frontend, Java architecture, and expansions.
- [Development log](docs/DEVELOPMENT_LOG.md) records decisions, what shipped, and what experiments showed.
- [Data and credits](data/README.md) explains the source, downsampling, and how to regenerate the archive.
- [Replay benchmark](docs/REPLAY_BENCHMARK.md) explains how to compare the two replay executors.
