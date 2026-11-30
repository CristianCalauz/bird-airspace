# Atlas deployment and smoke check

Bird Airspace runs as one Java 25 web service. The executable jar contains the browser assets and curated GPS archive, and Spring Boot serves them from the same origin as the API. Run a single replica so the in-memory replay sessions stay with the server that created them.

## Build and start

Use the [README build instructions](../README.md#run-locally) to package the jar. For a container host, build the repository Dockerfile, or load and run the Linux amd64 image from `backend/target/jib-image.tar`. The Jib build records the image digest in `backend/target/jib-image.digest`. [Container commands](../README.md#run-in-a-container)

Route HTTPS traffic to the service’s `PORT`, which defaults to `8080`. Forward `text/event-stream` responses without buffering on `/api/replays/{id}/events`. The service sends a snapshot immediately, sends a heartbeat while paused, and reconnects with a fresh snapshot. In secure contexts the share dialog can copy links directly to the clipboard. [Clipboard API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)

## Deploy on Render

The [Render Blueprint](../render.yaml) defines one free Docker web service named `bird-airspace`. It builds the repository Dockerfile and checks `/api/season` so a successful check confirms the GPS archive loaded. In a connected Render account, import the Blueprint from `CristianCalauz/bird-airspace` and apply the service. Render provides the public HTTPS URL after deployment. [Render Blueprints](https://render.com/docs/infrastructure-as-code) · [Render health checks](https://render.com/docs/health-checks)

Free services can spin down while idle. The smoke script waits up to 90 seconds for the atlas to replace the startup page, then checks the live stream on its usual deadline. [Render free service behavior](https://render.com/docs/free)

## Verify the deployment

Run the smoke check once the service responds. It checks the home page, catalogue, and bundled overview and detail relief tiles. Then it opens a paused event stream, seeks to a known fix, verifies frame order, and removes the test session.

```sh
node scripts/smoke.mjs http://127.0.0.1:8080
node scripts/smoke.mjs https://your-atlas.example.com
```

Open the published atlas on a desktop and a phone. In **Featured journeys**, open **Across the Strait of Gibraltar** and confirm that Linus B is selected at `2018-09-12T14:00:32.000Z`. Copy the journey link, open it in a new tab, and check that it restores the same paused position. Confirm the source citation under **Data & credits**. Reviewers can reproduce the concurrency comparison with the [benchmark commands](REPLAY_BENCHMARK.md#reproduce-the-workload).
