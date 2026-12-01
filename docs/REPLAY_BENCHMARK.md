# Replay concurrency benchmark

Each replay session has an independent Java clock. A `POST` changes that clock and wakes the stream when a command lands. Java holds one snapshot per writer and takes the next snapshot only after the transport write returns. A client reconnecting to the same session receives the current state. The browser checks snapshot sequence numbers so a frame already in transit cannot overwrite a newer acknowledgement. The server limits itself to 512 sessions, and unattached sessions become eligible for expiry after two idle minutes.

The default executor gives each active stream a virtual thread. The comparison executor uses 32 platform threads and a bounded queue for pending stream requests. The HTTP command handlers, data, serialization, and stream protocol stay identical across runs. This measures two configurations of the same blocking writer. [JDK virtual threads guide](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html) · [Spring MVC streaming guide](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html)

## Browser diagnostics

Open **Java replay diagnostics** under the timeline. The writer type comes from `Thread.currentThread().isVirtual()` inside the task that sends the SSE frames. The first-frame timer measures from opening the browser's EventSource to decoding its first replay frame using the browser's monotonic clock. The frame counter includes paused heartbeats, and the reconnect counter advances when an event stream opens again for the session. Changing track groups creates a new replay session with its own measurements.

The chart shows how many loopback clients received a playing frame in the final quarter of the local 30-second trials. The archive selector shows each pair of whole-cohort and single-bird profiles. A separate browser timing belongs to the current session. [All-species replay results](#all-species-replay-results)

In **Side-by-side replay**, turn on **Show Java stream diagnostics** to inspect the two live sessions in one tab. Each map’s playback counter counts decoded event frames with playback running. Its writer, first-frame time, and reconnect count belong to that map’s replay session. **Share comparison** copies a link that opens directly at the two paused replays with diagnostics enabled.

**Reconnect stream** opens a new event connection for that bird’s existing Java session. **Fresh frame in** measures from opening the replacement stream to decoding the first frame newer than the browser’s latest snapshot. For automatic recovery, the clock starts when the browser reports the connection error. The original first-frame time and accumulated counters stay with the replay.

**Writer connection** comes from the Java replay session. Each successful writer attachment increments the number under that session’s lock. A pooled platform thread can serve several attachments over time. Each event frame carries the number captured when its writer attached, and the browser shows a replacement number once it accepts a fresh recovery frame. The other replay keeps its own connection number.

**Java writer wait** uses the same JVM’s monotonic clock at two points. Timing starts after the controller looks up the replay and ends when the streaming task begins. It includes Spring’s async dispatch and any executor queue time. The value is fixed for that connection. The browser’s **Fresh frame in** timer covers its own request and frame delivery, including the server’s wait.

For a local comparison, run the [paired smoke check](DEPLOYMENT.md#verify-the-deployment) against the default virtual writer and then against a server started with `--bird.replay.writer=platform --bird.replay.platform-threads=2`. The two initial streams occupy both platform slots. The replacement can queue until the old crane writer detects that its transport closed. The check prints the initial and replacement wait for each run.

After a shared command, **Elapsed clock gap** shows the absolute difference between the two replay times measured from each bird’s first fix. **UTC clock gap** compares the two actual timestamps returned by Java for **Same UTC time**, **Resume both**, and seeks to independent times such as latitude crossings. **Request round trip** measures the browser time from sending the shared request through decoding its response. The readout describes the last successful shared command for those two sessions.

**Stream delivery** measures from sending the shared request to decoding the first event frame with the command’s revision or a later revision on each connection. The **Command delivery timeline** plots both stream arrivals and the decoded HTTP response on the same browser clock. A stream marker can appear to the left of the HTTP marker when its frame arrives first. The readout waits up to 15 seconds for each stream and the plot leaves its lane empty while there is no matching frame.

In **Live Java frame timeline**, **Compare frame spacing** plots consecutive playing frames in the displayed ten-second window. Java records monotonic elapsed time from each writer's start to the beginning of frame assembly. The browser records its own monotonic time after decoding the event. Each bar is a difference between two readings from the same clock, and both bars are placed at the later frame's browser arrival. Pairs share a writer connection and command revision. Both birds use one interval scale, and freezing the timeline keeps the bars and scale together.

### Frame trace CSV

Freeze a populated timeline and choose **Download frame trace CSV**. Each row is one displayed event. The browser sorts both lanes by arrival and writes the same capture while playback continues.

| Columns | Meaning |
| --- | --- |
| `lane`, `bird`, `replay_time_utc` | The displayed lane, bird name, and UTC timestamp in the historical replay. |
| `sequence`, `command_revision`, `playing` | The sequence number, revision, and playback state from Java. |
| `writer`, `writer_connection`, `writer_changed` | The Java thread mode, connection number within the replay, and the timeline’s writer-change marker. |
| `writer_wait_ms`, `writer_elapsed_ms` | Wait to start the Java writer, and elapsed time on its clock when frame assembly starts. |
| `arrival_ms_from_window_start` | Decoded arrival measured from the start of the frozen ten-second window on the browser clock. |
| `java_playback_interval_ms`, `browser_playback_interval_ms` | The two chart intervals in milliseconds. The cells stay blank until two consecutive playing frames in the capture share a connection and revision. |

Open **Paired command load test** to compare the recorded delivery counts across writer configurations. The trial selector shows either repeat or the sum of both repeats for each configuration. The atlas builds the chart from the same JSON linked below. [Paired command workload](#paired-command-workload)

## Live writer pool

Open **Live Java writer pool** inside **Java replay diagnostics** or in the paired replay demo with diagnostics enabled. The browser waits two seconds between readings while the panel is open. Active tasks include paused streams waiting for their next snapshot. The platform queue count comes from the writer executor’s queue. The JVM also runs virtual tasks through its own scheduler, so the virtual writer shows zero for the application’s executor queue.

To see a queue form locally, start the jar with `--bird.replay.writer=platform --bird.replay.platform-threads=1`. Open the atlas in one tab and wait for its stream to connect. Open the atlas and its writer pool panel in a second tab. The pool shows an occupied worker and the new stream waiting. Close the first tab and the second stream can attach to the freed worker.

To pass a worker between birds in one tab, start the jar with `--bird.replay.writer=platform --bird.replay.platform-threads=2`. Wait for the main atlas stream to connect, then choose **Try the Java replay demo** and open **Live Java writer pool**. One bird receives frames and the other waits. Choose **Release stream** on the connected bird and the waiting bird can receive its first frame. Choose **Resume stream**, then release the other bird to give the first one a worker again. In virtual mode all three streams can attach at once and releasing one drops the active count without a queue.

The browser closes its event connection when releasing the stream and asks Java to detach that connection number. Java wakes a writer waiting for its next frame and frees the pool slot when the task exits. Resuming opens a new connection to the same session and reports the time to its first fresh frame. An unattached session can expire after two idle minutes. If it expires, **Reconnect** starts a new session at the displayed replay time. [Browser connection close](https://developer.mozilla.org/en-US/docs/Web/API/EventSource/close)

## Live writer comparison

Open **Compare Java writer scheduling** in the paired replay demo. Select the default three storks or all 15 storks from the Autumn 2018 archive. **Run writer comparison** submits identical tracks to a virtual-thread-per-task executor and a fixed pool of one, two, or three platform workers. Each task builds five advancing frames in memory and waits for the next snapshot at the normal playback cadence. The timing starts just before the first replay submission, after the virtual executor completes an empty task and all selected platform workers meet at a Java barrier. [Open the local scheduling demo](http://localhost:8080/?demo=java&panels=scheduling#paired-replay) · [Java executor documentation](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Executors.html) · [Java barrier documentation](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CyclicBarrier.html)

Both charts use the same JVM time axis. The hatched span runs from submission to task entry, so it includes scheduling and any wait in the fixed pool’s queue. **At once** is the largest number of overlapping measured task intervals. The JVM admits one comparison at a time. It gives the three-stork trial five seconds and the full-season trial seven seconds, including executor warm-up. The trial uses its own executors alongside the atlas’s live streams. [HTTP streaming load trial results](#local-results)

Java captures `Thread.threadId()` in each task. Compare IDs within a run to see which replay tasks shared a worker. Each dot uses a timestamp from `System.nanoTime()` immediately after Java generated that frame. Hover over a dot to see its elapsed time on the chart and its UTC time in the archived replay. The response also includes both values in each task’s `frames` array as `elapsedMs` and `replayTime`, with the archive time in Unix milliseconds.

`POST /api/replays/writer-comparison` defaults to the three-stork sample and one platform worker. Pass `workload=season` for the larger trial and `platformWorkers=1`, `2`, or `3` to choose the fixed pool size. Each task’s `track` is its `cohort/bird` key in the atlas.

Choose **Play at ½ speed** after the trial to move the shared cursor from the current selection through the recorded intervals. A task starts running at `startedMs` and is finished at `finishedMs`. Each frame joins the total and fills its dot when the cursor reaches the frame’s `elapsedMs`. The browser plays these timestamps from the completed report while the atlas’s live Java streams continue independently.

Move **Elapsed time** or close the panel to pause playback. The arrow keys move one millisecond at a time, and Home and End jump to the edges of the chart. **Replay at ½ speed** starts at zero once the cursor reaches the end.

**Share comparison** encodes the workload and platform worker count in the atlas link. Follow the link and choose **Run writer comparison** to measure the same configuration again. [Open 15 storks with three workers locally](http://localhost:8080/?demo=java&panels=scheduling&workload=season&platformWorkers=3#paired-replay)

### Recorded scheduling report

The portable report bundles results from two requests to the writer-comparison endpoint with the full Autumn 2018 workload and one and three platform workers. It uses the atlas’s chart and opens at 200 ms by default. **Measurement method** explains how the JVM collected the timings and shows the source revision. **Share this view** on the hosted report captures the worker count and cursor in the URL. [Stored Java measurements](../frontend/src/writer-scheduling-capture.json) · [Hosting the report](DEPLOYMENT.md#host-the-recorded-scheduling-report)

To refresh the capture, start the jar you want to measure and pass its full source commit and Java version to the capture script. This example records the same configuration as the bundled run. Build the frontend to regenerate `frontend/dist/scheduling-report.html` from the resulting JSON.

```sh
node scripts/capture-writer-scheduling.mjs http://127.0.0.1:8080 ca6cfcd1c20550c5bad19d9d490f89667bb2b7d4 "Eclipse Temurin 25.0.5.1+2"
npm --prefix frontend run build
```

## GPS archive imports

Open **GPS archive imports** inside **Java replay diagnostics**. The JVM takes one monotonic timestamp before submitting the GPS files to its virtual-thread executor. Each bar spans the task’s entry through parsing, track indexing, and closing its reader. The batch duration ends when the startup code has collected every result. The report captures `Thread.currentThread().isVirtual()` in each task and keeps the importer’s observation, bird, invalid-row, and duplicate-timestamp counts.

The API returns the startup report for the Java process serving the request. Task intervals can overlap when work is waiting for a scheduler or an input stream. The import executor is separate from the replay writers, so the same report is available with either replay writer configuration.

## Season analysis timing

The daily sample index is built once per season and server process. The controller reports how a request obtained the index in the `season-index` metric. The `built` description means it scheduled the build. The `shared` description means it found the shared `CompletableFuture` still pending. The `cached` description means it found a completed index. [Server-Timing specification](https://www.w3.org/TR/server-timing/#the-server-timing-header-field)

**Original index build** measures from the analysis worker starting until the index is ready. Later requests report that same duration. **This ranking** corresponds to `season-rank` and measures applying the requested filters and preparing the ranked result for serialization. Both values use the JVM’s monotonic clock and are reported in milliseconds.

Open **Parallel season analyses** below the two maps in the Java replay demo. **Run parallel analyses** starts the closest-pair rankings, daily counts, and close-day rankings for the first bird’s season together. On a fresh server, one request schedules the build. Requests that arrive before completion join the same future. Once the index is ready, subsequent requests reuse it. The readout reports each request’s observed state. **Java query** reports that request’s analysis duration after the index is available. **Browser response** and its bar measure from the start of the batch through decoding that response, using the browser’s clock. [Open the local Java replay demo](http://localhost:8080/?left=first%2Flinus-b&right=crane-2016%2Fcrane-15015&chart=distance&align=elapsed&view=streams#paired-replay)

Run the paired smoke check against a freshly started atlas to see the season index build while both replay streams are open. It requests closest-pair rankings, daily counts, close-day rankings, and a pair history concurrently, then repeats the bird query to check reuse. The processing times for those analyses are `season-rank`, `season-count`, `season-repeat`, and `season-history`. In the browser, open **Closest pairs by season**, then change the bird or dates to see the finished index reused. [Paired smoke check](DEPLOYMENT.md#verify-the-deployment)

## Local results

On 30 November 2026, the v0.3 virtual-thread configuration delivered frames to all 64 viewers during the eight-second run. The 32-thread platform pool served 32 of 64 viewers during that window. Both configurations served all 16 viewers in the smaller run. The same replay backend is included in v1.0.

| Replay writer | Offered | Received a frame | First frame p95 | Update delay p95, normal readers | Peak server working set |
| --- | ---: | ---: | ---: | ---: | ---: |
| Virtual threads | 16 | 16 | 14.5 ms | 1 ms | 221.8 MiB |
| 32 platform threads | 16 | 16 | 23.5 ms | 1 ms | 230.6 MiB |
| Virtual threads | 64 | 64 | 42.6 ms | 2 ms | 237.6 MiB |
| 32 platform threads | 64 | 32 | 39.2 ms | 1 ms | 241.8 MiB |

At 64 viewers the platform pool's latency percentiles cover its 32 served viewers. Its remaining requests waited for a writer. Slow readers that received frames saw p95 delays of about 6.1 seconds in all four runs, which includes time spent waiting to consume data. There were zero command errors, stream errors, or reconnect attempts during the load runs. Reconnect behavior was checked separately.

Each row is a single loopback sample on Windows with 16 logical processors, Temurin JDK 25.0.5.1+2, and Node 24.22.3. Server working set was sampled every 300 ms while the load client ran. Both writer modes were profiled. The load results describe this machine, workload, and pool size.

Flight Recorder captured 80 `replay-writer-` virtual-thread starts across the two virtual runs. In platform mode it captured 28 new platform writer threads after four were created in warm-up, bringing the pool to 32. Stack traces attributed 5,808 platform writer waits to `ReplaySession.next`, where each stream waits for its next snapshot. The recordings contained zero `jdk.VirtualThreadPinned` events.

### Diagnostics build repeat

The eight-second trial was repeated after adding stream writer metadata. Each mode ran after the same four-viewer warm-up. The benchmark ran on loopback with one process per mode. Both runs logged zero command and stream errors.

| Replay writer | Received a frame | First frame p95 among served viewers | Update delay p95, normal readers |
| --- | ---: | ---: | ---: |
| Virtual threads | 64/64 | 40.2 ms | 1 ms |
| 32 platform threads | 32/64 | 39.4 ms | 1 ms |

## Mixed replay results

The 30-second workload offers 64 clients in round-robin order across six profiles. Each of the western stork, eastern stork, and osprey groups has a whole-cohort replay and an individual replay. The individual profiles follow Linus B, Gili, and Osprey 52029. Each seek uses the selected profile’s own archived time bounds. Twelve readers pause for 350 ms after each network chunk, and every 1,800 ms a rotating quarter of the clients sends a seek followed by play.

Each trial starts a fresh JVM and warms it with 12 mixed viewers for four seconds. The measured order was virtual, platform with 32 writers, platform with 64 writers, then the reverse order. The 64-writer run offers the platform pool one writer slot per viewer.

The two trials for each configuration produced the same final-quarter counts. The remaining columns show the range across the two runs.

| Stream writer | Viewers receiving playback in the final quarter | Frames parsed | First-frame p95 | Normal-reader update p95 | Command-pair p95 | Peak JVM working set |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Virtual threads | 64/64 | 24,828–24,838 | 28.2–29.5 ms | 0 ms | 13.2–14.0 ms | 279.7–290.5 MiB |
| 32 platform threads | 32/64 | 12,429–12,441 | 28.9–31.5 ms | 0–1 ms | 13.2–13.7 ms | 276.4–283.4 MiB |
| 64 platform threads | 64/64 | 24,853–24,875 | 28.3–45.1 ms | 0 ms | 12.5–14.7 ms | 291.6–299.8 MiB |

The 32-thread pool kept its remaining 32 streams queued. All 256 seek-and-play command pairs completed in every run, including commands for queued sessions. When configured with 64 writers, the platform pool served all 64 clients. Normal-reader update p95 was within one millisecond in all trials. The intentionally paused readers had update p95 of about 23.1–23.3 seconds, which includes time waiting to consume queued bytes.

The runs used Windows with 16 logical processors, Temurin JDK 25.0.5.1+2, and Node 24.22.3. The recorded output contains CPU time, counts by replay profile, and every trial’s error and cleanup counters. [Per-trial results](../bench/results/mixed-replay-2026-11-30.json)

The final-quarter count measures clients that parsed at least one playing frame in the last 7.5 seconds. First-frame latency starts when the client requests the event stream. Update delay subtracts the server’s emission timestamp from the time the client parses the frame, using the local wall clock at millisecond resolution. Frame percentiles include served clients, and the command-pair percentile includes successful seek-and-play pairs from all offered clients. The peak working set was sampled every 300 ms. Working set and CPU time refer to the whole JVM during the measured client run.

## All-species replay results

The all-species workload adds the common crane archive and an individual replay for Crane 15015. Together with the six original mixed profiles, it offers eight viewers to each of eight profiles. The client verifies the session ID and set of bird IDs on the first frame it parses for each viewer.

Every 1,800 ms, two viewers from each profile seek and resume playback. Each viewer rotates through positions at one-sixth, two-sixths, three-sixths, and four-sixths of its own replay window over the four rounds in which it participates. Twelve viewers pause reading for 350 ms after each delivered chunk. Each JVM runs the same 12-viewer warm-up before measurement. The trials used the same writer order and sampling interval as the earlier mixed runs.

| Stream writer | Viewers receiving playback in the final quarter | Frames parsed | First-frame p95 | Normal-reader update p95 | Command-pair p95 | Peak JVM working set |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Virtual threads | 64/64 | 24,684–24,851 | 21.7–29.3 ms | 1 ms | 14.7–51.4 ms | 291.6–292.0 MiB |
| 32 platform threads | 32/64 | 12,248–12,277 | 32.7–46.1 ms | 0–1 ms | 14.6–21.3 ms | 289.1–290.2 MiB |
| 64 platform threads | 64/64 | 24,816–24,826 | 27.8–32.6 ms | 0–1 ms | 15.0–15.7 ms | 298.0–306.0 MiB |

All 256 command pairs completed in each trial, with 32 pairs per profile. There were no stream, command, or cleanup errors and zero reconnects. The 32-writer pool kept 32 streams queued while their controls continued to respond. Its exact served viewers varied within some archives, with the same totals per archive across both runs.

| Archive | Virtual threads | 32 platform threads | 64 platform threads |
| --- | ---: | ---: | ---: |
| Western storks | 16/16 | 9/16 | 16/16 |
| Eastern storks | 16/16 | 8/16 | 16/16 |
| Ospreys | 16/16 | 8/16 | 16/16 |
| Cranes | 16/16 | 7/16 | 16/16 |

These loopback results use the metric definitions above, including first-frame percentiles calculated over served viewers. The runs used the full v1.25 archive on Windows with 16 logical processors, Temurin JDK 25.0.5.1+2, and Node 24.22.3. The raw data includes CPU time, slow-reader delays, and counts for each of the eight profiles. [All-species trial data](../bench/results/all-species-replay-2026-11-30.json)

## Paired command workload

The paired workload opens 32 Linus B and Crane 15015 comparisons, with 64 event streams in total. Every 750 ms a rotating group of eight pairs sends a shared pause followed by a shared play at one of four elapsed times common to both journeys. The trial runs for 14 seconds with all readers consuming normally. Each JVM starts fresh and receives the same eight-stream, three-second warm-up before measurement.

For each command acknowledged during the trial, the client records HTTP round trip and the elapsed clock gap in the two Java snapshots. It checks each stream for the first parsed frame whose revision is at least the acknowledged revision. The count closes at the trial boundary. **Both-stream delivery p95** measures from issuing the command to parsing the later of the two matching frames, among commands with two deliveries.

The `pairedCommands` counters describe individual HTTP commands. The `commandPairs` counter tracks complete pause-and-play sequences for the paired workload.

Each row covers two local trials with 288 acknowledged commands per trial. The clock gap in Java’s paired snapshots was 0 ms throughout all six trials.

| Stream writer | Streams with a frame | Delivered to both | Delivered to one | Delivered to neither | HTTP p95 | Both-stream delivery p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Virtual threads | 64/64 | 288/288 | 0 | 0 | 7.7–8.5 ms | 7.8–8.0 ms |
| 32 platform threads | 32/64 | 136–144/288 | 0–18 | 134–144 | 8.9–9.1 ms | 10.2–12.4 ms |
| 64 platform threads | 64/64 | 288/288 | 0 | 0 | 9.8–10.0 ms | 10.4–10.7 ms |

The 32-thread pool served 32 streams in both trials. In the first run some pairs had only one active stream, and in the second the active streams belonged to complete pairs. Both-stream latency in that row covers the commands with two deliveries. All six trials completed 144 pause-and-play sequences each and reported zero command, stream, and cleanup errors.

The trials ran on loopback on Windows with 16 logical processors, Temurin JDK 25.0.5.1+2, and Node 24.22.3. [Raw trial data](../bench/results/paired-replay-2026-11-30.json)

## Reproduce the workload

Build the application using the [README](../README.md#run-locally). Start one writer mode at a time and keep the load generator and server on the same host so timestamp subtraction uses one system clock.

```sh
java -jar backend/target/bird-airspace-1.0.0.jar --bird.replay.writer=virtual
```

Run these commands in another terminal.

```sh
node bench/replay-load.mjs --viewers=4 --seconds=2 --slow-every=0 --seek-every-ms=0
node bench/replay-load.mjs --viewers=16 --seconds=8
node bench/replay-load.mjs --viewers=64 --seconds=8
```

Restart the server with `--bird.replay.writer=platform --bird.replay.platform-threads=32` and use the same commands. The measured runs seek a rotating quarter of the sessions every 1,800 ms. Every fourth reader pauses consumption for 350 ms after each delivered chunk. This models a slow consumer and includes any bytes queued by the client or transport in the measured delay.

The script reports how many viewers received a frame, the 95th-percentile time from opening a stream to parsing its first frame, and the 95th-percentile delay from server emission to client parsing. First-frame and update percentiles use successful samples. Read them alongside the count of viewers who received a frame. The script also reports command errors, stream errors, and reconnect attempts.

For the mixed trials, run the following workload with each of `--bird.replay.writer=virtual`, `--bird.replay.writer=platform --bird.replay.platform-threads=32`, and `--bird.replay.writer=platform --bird.replay.platform-threads=64`. Use `--debug=false --logging.level.root=INFO` in each run and restart the server before each warm-up.

```sh
node bench/replay-load.mjs --workload=mixed --viewers=12 --seconds=4 --slow-every=0 --seek-every-ms=0
node bench/replay-load.mjs --workload=mixed --viewers=64 --seconds=30 --slow-every=5
```

The JSON also includes the stream writer type, counts by replay profile, the number and p95 duration of complete command pairs, and cleanup errors.

For the all-species trials, use the same JVM options and alternate through the configurations in both orders. Restart the JVM before each warm-up.

```sh
node bench/replay-load.mjs --workload=all-species --viewers=12 --seconds=4 --slow-every=0 --seek-every-ms=0
node bench/replay-load.mjs --workload=all-species --viewers=64 --seconds=30 --slow-every=5
```

For the paired trials, restart the JVM for each run with the same three writer configurations. The viewer count is the number of streams, with two streams per comparison.

```sh
node bench/replay-load.mjs --workload=paired --viewers=8 --seconds=3 --slow-every=0 --seek-every-ms=500
node bench/replay-load.mjs --workload=paired --viewers=64 --seconds=14 --slow-every=0 --seek-every-ms=750
```

## Record the JVM

Use `jcmd` to identify the server process. Start the recording after warm-up and stop it after both measured runs. Sample the server's resident memory during each measured run, using `Get-Process` and `WorkingSet64` on Windows.

```sh
jcmd <server-pid> JFR.start name=bird-replay settings=profile "jdk.VirtualThreadStart#enabled=true" "jdk.VirtualThreadEnd#enabled=true"
jcmd <server-pid> JFR.stop name=bird-replay filename=replay.jfr
jfr summary replay.jfr
```

The `replay-writer-` thread name identifies the stream writers. The Spring server also uses virtual threads for ordinary HTTP handling in both modes, so the recording's total virtual-thread counts include those handlers.
