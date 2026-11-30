# Replay concurrency benchmark

Each browser tab creates a replay with an independent clock. A `POST` changes that clock and wakes the stream when a command lands. Java holds one snapshot per writer and takes the next snapshot only after the transport write returns. A client reconnecting to the same session receives the current state. The browser checks snapshot sequence numbers so a frame already in transit cannot overwrite a newer acknowledgement. The server limits itself to 512 sessions, and unattached sessions become eligible for expiry after two idle minutes.

The default executor gives each active stream a virtual thread. The comparison executor uses 32 platform threads and a bounded queue for pending stream requests. The HTTP command handlers, data, serialization, and stream protocol stay identical across runs. This measures two configurations of the same blocking writer. [JDK virtual threads guide](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html) · [Spring MVC streaming guide](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html)

## Browser diagnostics

Open **Java replay diagnostics** under the timeline. The writer type comes from `Thread.currentThread().isVirtual()` inside the task that sends the SSE frames. The first-frame timer measures from opening the browser's EventSource to decoding its first replay frame using the browser's monotonic clock. The frame counter includes paused heartbeats, and the reconnect counter advances when the same EventSource opens again. Changing track groups creates a new replay session with its own measurements.

The chart shows the number of clients that received at least one frame in a local eight-second run with 64 offered viewers. A separate browser timing belongs to the current session.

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

The atlas chart uses the 64-viewer result repeated after adding writer metadata. Each mode ran for eight seconds after the same four-viewer warm-up. The benchmark ran on loopback with one process per mode. Both runs logged zero command and stream errors.

| Replay writer | Received a frame | First frame p95 among served viewers | Update delay p95, normal readers |
| --- | ---: | ---: | ---: |
| Virtual threads | 64/64 | 40.2 ms | 1 ms |
| 32 platform threads | 32/64 | 39.4 ms | 1 ms |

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

## Record the JVM

Use `jcmd` to identify the server process. Start the recording after warm-up and stop it after both measured runs. Sample the server's resident memory during each measured run, using `Get-Process` and `WorkingSet64` on Windows.

```sh
jcmd <server-pid> JFR.start name=bird-replay settings=profile "jdk.VirtualThreadStart#enabled=true" "jdk.VirtualThreadEnd#enabled=true"
jcmd <server-pid> JFR.stop name=bird-replay filename=replay.jfr
jfr summary replay.jfr
```

The `replay-writer-` thread name identifies the stream writers. The Spring server also uses virtual threads for ordinary HTTP handling in both modes, so the recording's total virtual-thread counts include those handlers.
