# Bird Airspace development log

Add the newest dated entry at the top. Record the change or question, what we tried, what the evidence showed, and the next step. Link the relevant commit, demo, screenshot, or benchmark so a future reader can trace the outcome.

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
