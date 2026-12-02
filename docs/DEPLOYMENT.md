# Atlas deployment and smoke check

Bird Airspace runs as one Java 25 web service. The executable jar contains the browser assets and curated GPS archive, and Spring Boot serves them from the same origin as the API. Run a single replica so the in-memory replay sessions stay with the server that created them.

## Build and start

Use the [README build instructions](../README.md#run-locally) to package the jar. For a container host, build the repository Dockerfile, or load and run the Linux amd64 image from `backend/target/jib-image.tar`. The Jib build records the image digest in `backend/target/jib-image.digest`. [Container commands](../README.md#run-in-a-container)

Route HTTPS traffic to the service’s `PORT`, which defaults to `8080`. Forward `text/event-stream` responses without buffering on `/api/replays/{id}/events`. The service sends a snapshot immediately, sends a heartbeat while paused, and reconnects with a fresh snapshot. In secure contexts the share dialog can copy links directly to the clipboard. [Clipboard API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)

## Check the container on GitHub

The **Replay container** workflow builds the same Dockerfile as Render on Linux. Maven runs the Java tests during the build. The workflow then starts the image with `PORT=10000` and runs the crane and paired replay smoke checks against each Java writer mode. If a check fails, the job prints the container’s logs before removing it. [Workflow runs](https://github.com/CristianCalauz/bird-airspace/actions/workflows/replay-container.yml)

The workflow runs on pushes and pull requests to `main` and can also run from the Actions tab. The production HTTPS smoke check still runs separately against the service URL once a host is assigned. [Verify the deployment](#verify-the-deployment)

## Download the tested jar

1. Open the **Replay container** workflow, select **Run workflow**, and choose `main`. Starting the workflow requires write access to the repository. [Workflow runs](https://github.com/CristianCalauz/bird-airspace/actions/workflows/replay-container.yml) · [GitHub workflow documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
2. After the run succeeds, open its **Artifacts** section and download `bird-airspace-<commit>-<attempt>`. The manual run copies the jar from the image after both writer modes pass the smoke checks. The download is available to signed-in users with repository access and expires after 14 days. [GitHub artifact downloads](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)
3. Extract the ZIP. To verify the jar, run `shasum -a 256 -c bird-airspace.jar.sha256` on macOS or `sha256sum -c bird-airspace.jar.sha256` on Linux. In PowerShell, compare `(Get-FileHash .\bird-airspace.jar -Algorithm SHA256).Hash` with the first field in `bird-airspace.jar.sha256`.
4. With Java 25 on your path, run `java -jar bird-airspace.jar --server.address=127.0.0.1` from the extracted folder. Open [localhost:8080](http://127.0.0.1:8080) to use the bundled maps, tracks, and historical winds.

## Download the recorded scheduling report

1. Start a manual **Replay container** run as described above. After the smoke checks pass in both writer modes, the run extracts `scheduling-report.html` from the same jar it will upload. [Workflow runs](https://github.com/CristianCalauz/bird-airspace/actions/workflows/replay-container.yml)
2. Download `bird-airspace-scheduling-report-<commit>-<attempt>` from the run’s **Artifacts** section. The ZIP is available for 14 days to signed-in users with repository read access. [GitHub artifact downloads](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)
3. Extract the ZIP and open `scheduling-report.html` in a browser. To verify it, run `sha256sum -c scheduling-report.html.sha256` on Linux or `shasum -a 256 -c scheduling-report.html.sha256` on macOS. In PowerShell, compare `(Get-FileHash .\scheduling-report.html -Algorithm SHA256).Hash` with the first field in `scheduling-report.html.sha256`.

The artifact name identifies the build that packaged the report. The source commit displayed inside the report identifies the JVM code used to capture the measurements. [Capture method](REPLAY_BENCHMARK.md#recorded-scheduling-report)

## Host the recorded scheduling report

Use the built `scheduling-report.html` as `index.html` on a static host. The file includes both recordings, the chart, the measurement method, and the public data and Java API references. It also opens directly from disk. From the hosted page, use **Share this view** to copy the current recording and elapsed time. For example, append `?workers=3&at=600` to open the three-worker run at 600 ms.

## Deploy on Render

The [Render Blueprint](../render.yaml) defines one free Docker web service named `bird-airspace`. It builds the repository Dockerfile and checks `/api/season`. Use a Render workspace with GitHub access to `CristianCalauz/bird-airspace`, import the Blueprint, and apply it. Copy the HTTPS URL from the service dashboard. Render sets `PORT` to `10000` by default. [Render Blueprints](https://render.com/docs/infrastructure-as-code) · [Web service port](https://render.com/docs/web-services#port-binding) · [Render health checks](https://render.com/docs/health-checks)

Free services can spin down while idle. The smoke script waits up to 90 seconds for the atlas to replace the startup page and retries connections that close before the homepage responds. Once the homepage is ready, each live stream check has its own deadline. [Render free service behavior](https://render.com/docs/free)

## Verify the deployment

Run the smoke check with the exact service URL. The default check verifies the home page, the JavaScript entry and its separate map renderer bundle, the track catalogue, and bundled overview and detail relief tiles. It matches the startup import report to the catalogue and checks that each file was read on a virtual thread. It opens a paused event stream, seeks to a known fix, releases its Java writer, and reconnects on the same session. The next frame must preserve the sought time and paused state. Repeating the first release request must leave the new stream attached so it can deliver a heartbeat.

```sh
node scripts/smoke.mjs http://127.0.0.1:8080
node scripts/smoke.mjs https://your-atlas.example.com --crane --writer=virtual
node scripts/smoke.mjs https://your-atlas.example.com --paired --writer=virtual
```

For the portfolio link, append `/?demo=java#paired-replay` to the service origin. It opens the stork and crane with the live frame timeline expanded. On a desktop and phone, choose **Play** in the stork’s lane and confirm that the crane stays paused. `/?demo=java&panels=scheduling&workload=season#paired-replay` opens the scheduling panel with **15 autumn storks** and one platform worker. Run it and move **Elapsed time** to compare the counts. Reopen with `&platformWorkers=3` before the `#paired-replay` fragment and confirm that both scheduling settings are selected.

The public launch command starts the featured Crane 15015 replay at `2016-11-29T06:30:34.000Z`. It checks that the first frame contains that crane’s recorded coordinates and 1,222 m altitude. `--writer=virtual` requires the virtual-thread writer in the stream. Omit `--crane` to check the original stork archive, or use `--writer=platform` on a server configured with platform writers.

`--paired` checks the shareable demo with Linus B and Crane 15015. It requests the shared page and its browser assets, opens two concurrent event streams, and matches both paused first frames to their GPS fixes. With both streams open, it checks the live writer counts and requests closest-pair rankings, daily counts, close-day rankings, a pair history, and the CSV export concurrently. It checks the 135 m Linus B–Redrunner sample in both formats, verifies that a GPS gap keeps its own CSV row, and checks that all analyses use the same index build. It plays Linus B and checks that the crane still sends paused heartbeats. It then closes the crane stream, reads an advancing stork frame on the original connection, and reconnects the crane to verify a new writer connection on the same paused replay. One paired seek returns both streams to their first fixes. The script checks that writer wait stays fixed per connection, removes both sessions, and prints the crane’s two wait values and the browser link. Open that link on a desktop and a phone to check the maps and diagnostics.

The paired smoke check also verifies the Kosovo to Tanzania catalogue, reads its wind fields on both sides of the year boundary, and opens Paqe’s southernmost fix on its Java stream. It matches the five Autumn 2008 osprey counts and checks Osprey 74991’s featured coordinates and altitude on its Java stream. It matches Java frame wind samples to the archived fields at a recorded fix and an estimated position, then seeks into a GPS gap and checks for a frame without a sample. During paired playback it runs the three-stork writer comparison at each pool size and the 15-stork trial with one and three workers. It matches track keys and frame times to the catalogue, checks thread types and overlap, and confirms serial reuse of a single platform thread. Invalid workload and worker options must return HTTP 400.

The paired check matches the spring 2017 crane counts and wind fields over Spain, Germany, and Lithuania. It opens Crane 15015’s 1 March fix and seeks the same replay to its final March fix. Both Java frames are checked against the archived altitude and daily wind vector.

The paired check also matches the six Autumn 2009 osprey track counts, checks the first and last daily wind fields, and opens Osprey 94757’s featured Atlantic coast fix on a Java stream. It checks the recorded time, coordinates, 18 m altitude, and the nearest wind vector.

The jar serves the recorded comparison at `/scheduling-report.html`. The frontend build writes the same self-contained HTML to `frontend/dist/scheduling-report.html`. Open it from disk for offline review or copy that one file to a static portfolio host. The report includes the exact Java and source revision used for the capture. [Capture method](REPLAY_BENCHMARK.md#recorded-scheduling-report)

If the check reports that Render has no service assigned to the hostname, open the service dashboard and use the URL shown there. The smoke check detects this case from Render’s `no-server` routing header.

Open the published atlas on a desktop and a phone. In **Featured journeys**, open **A crane reaches Spain** and confirm that Crane 15015 is selected at the same paused fix. Copy the journey link and open it in a new tab to check that it restores the selected bird and time. In **Atlas tour**, open **Find the closest stork pairs** and check that the dated matrix shows 90 of 105 pairs with a shared sample. Clear the dates and verify that **Java season analysis** reports reuse of the finished index. Confirm the source citation under **Data & credits**. Reviewers can reproduce the concurrency comparison with the [benchmark commands](REPLAY_BENCHMARK.md#reproduce-the-workload).

Use the README’s two-season osprey overlap link with the published host. Choose **Replay from overlap start**, open a **Share comparison** link in a new tab, and check that both clocks are paused at the displayed UTC start times. Choose **Return to compared routes** to check that the same overlap and map gap reopen. [Osprey example](../README.md)
