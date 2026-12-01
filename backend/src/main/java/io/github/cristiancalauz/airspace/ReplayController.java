package io.github.cristiancalauz.airspace;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeoutException;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/replays")
class ReplayController {
    private final ReplaySessions sessions;
    private final MigrationLibrary library;
    private final ObjectMapper json;
    private final ReplayWebConfig replayWeb;
    private final WriterComparison comparison;
    private final WindArchive wind;

    ReplayController(ReplaySessions sessions, MigrationLibrary library, ObjectMapper json, ReplayWebConfig replayWeb,
            WriterComparison comparison, WindArchive wind) {
        this.sessions = sessions;
        this.library = library;
        this.json = json;
        this.replayWeb = replayWeb;
        this.comparison = comparison;
        this.wind = wind;
    }

    @GetMapping("/writer-pool")
    ResponseEntity<ReplayWebConfig.WriterPool> writerPool() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(replayWeb.writerPool());
    }

    @PostMapping("/writer-comparison")
    ResponseEntity<WriterComparison.Report> compareWriters(
            @RequestParam(name = "platformWorkers", defaultValue = "1") int platformWorkers,
            @RequestParam(name = "workload", defaultValue = "sample") String workload)
            throws InterruptedException, ExecutionException {
        if (platformWorkers < 1 || platformWorkers > WriterComparison.MAX_PLATFORM_WORKERS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose one to three platform workers");
        }
        var seasonTracks = library.seasonTracks(MigrationLibrary.DEFAULT_SEASON);
        var tracks = switch (workload) {
            case "sample" -> seasonTracks.stream()
                    .filter(track -> track.key().startsWith(MigrationLibrary.DEFAULT_COHORT + "/"))
                    .limit(WriterComparison.SAMPLE_BIRDS).toList();
            case "season" -> seasonTracks.stream().limit(WriterComparison.MAX_BIRDS).toList();
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose the sample or season workload");
        };
        try {
            return comparison.run(tracks, platformWorkers)
                    .map(result -> ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result))
                    .orElseGet(() -> ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).cacheControl(CacheControl.noStore())
                            .header(HttpHeaders.RETRY_AFTER, "1").build());
        } catch (TimeoutException timeout) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Writer comparison took too long", timeout);
        }
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ReplaySession.Frame create(@RequestBody Create request) {
        String cohort = request.cohort() == null ? MigrationLibrary.DEFAULT_COHORT : request.cohort();
        var archive = library.archive(cohort).orElseThrow(() -> notFound("Unknown cohort"));
        var bird = request.birdId() == null ? null : archive.bird(request.birdId()).orElseThrow(() -> notFound("Unknown bird"));
        boolean includeWind = Boolean.TRUE.equals(request.includeWind());
        if (includeWind && bird == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Wind samples require a bird replay");
        }
        if (request.speed() != null && !validSpeed(request.speed())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid replay speed");
        }
        double speed = request.speed() == null ? ReplaySession.DEFAULT_SPEED : request.speed();
        var session = sessions.create(archive, bird, request.time(), includeWind ? wind : null, speed).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Replay capacity is full"));
        return session.frame(session.initialState());
    }

    @PostMapping("/{id}/commands")
    ReplaySession.Frame command(@PathVariable UUID id, @RequestBody ReplaySession.Command command) {
        validate(command);
        var session = replay(id);
        var state = session.apply(command);
        if (state == null) throw notFound("Unknown replay");
        return session.frame(state);
    }

    @PostMapping("/paired-commands")
    PairedFrames pairedCommand(@RequestBody PairedCommand request) {
        var leftTarget = request.left();
        var rightTarget = request.right();
        if (leftTarget == null || rightTarget == null || leftTarget.id() == null || rightTarget.id() == null
                || leftTarget.id().equals(rightTarget.id())
                || (request.speed() != null && !"speed".equals(request.action()))
                || ("speed".equals(request.action()) && (leftTarget.time() != null || rightTarget.time() != null))
                || (request.until() != null && (leftTarget.time() == null || !leftTarget.time().equals(rightTarget.time())
                        || leftTarget.until() != null || rightTarget.until() != null))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid paired replay command");
        }
        Long leftEnd = request.until() == null ? leftTarget.until() : request.until();
        Long rightEnd = request.until() == null ? rightTarget.until() : request.until();
        var leftCommand = new ReplaySession.Command(request.action(), leftTarget.time(), request.speed(), leftEnd);
        var rightCommand = new ReplaySession.Command(request.action(), rightTarget.time(), request.speed(), rightEnd);
        validate(leftCommand);
        validate(rightCommand);
        var left = replay(leftTarget.id());
        var right = replay(rightTarget.id());
        if ((leftEnd != null && !left.covers(leftTarget.time(), leftEnd))
                || (rightEnd != null && !right.covers(rightTarget.time(), rightEnd))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Shared play must fit both replay time spans");
        }
        var state = ReplaySession.applyTogether(left, leftCommand, right, rightCommand, System::nanoTime);
        if (state == null) throw notFound("Unknown replay");
        return new PairedFrames(left.frame(state.left()), right.frame(state.right()));
    }

    @GetMapping(value = "/{id}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    ResponseEntity<StreamingResponseBody> events(@PathVariable UUID id, HttpServletResponse response) {
        var session = replay(id);
        long acceptedAt = System.nanoTime();
        return ResponseEntity.ok().contentType(MediaType.TEXT_EVENT_STREAM)
                .header("Cache-Control", "no-cache, no-transform")
                .header("X-Accel-Buffering", "no")
                .body(output -> stream(session, output, response, acceptedAt));
    }

    @DeleteMapping("/{id}/events/{connection}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void stopStreaming(@PathVariable UUID id, @PathVariable long connection) {
        replay(id).stopStreaming(connection);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) {
        sessions.delete(id);
    }

    private void stream(ReplaySession session, OutputStream output, HttpServletResponse response, long acceptedAt) {
        long startedAt = System.nanoTime();
        double writerWaitMs = (startedAt - acceptedAt) / 1_000_000.0;
        Thread writer = Thread.currentThread();
        long writerConnection = session.attach(writer);
        if (writerConnection == 0) return;
        try {
            String writerType = writer.isVirtual() ? "virtual" : "platform";
            long revision = -1;
            ReplaySession.State state;
            while ((state = session.next(writer, revision)) != null) {
                double writerElapsedMs = (System.nanoTime() - startedAt) / 1_000_000.0;
                var frame = session.frame(state, writerType, writerConnection, writerWaitMs, writerElapsedMs);
                String event = "id: " + frame.sequence() + "\nevent: frame\ndata: " + json.writeValueAsString(frame) + "\n\n";
                output.write(event.getBytes(StandardCharsets.UTF_8));
                response.flushBuffer();
                revision = state.revision();
            }
        } catch (InterruptedException interrupted) {
            writer.interrupt();
        } catch (IOException disconnected) {
            // A closed transport cannot receive another snapshot. Detach the writer below.
        } finally {
            session.detach(writer);
        }
    }

    private ReplaySession replay(UUID id) {
        return sessions.find(id).orElseThrow(() -> notFound("Unknown replay"));
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private static void validate(ReplaySession.Command command) {
        if (command.until() != null && (!"play".equals(command.action()) || command.time() == null || command.until() < command.time())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid replay end time");
        }
        boolean valid = switch (command.action()) {
            case "play", "pause" -> true;
            case "resume" -> command.time() == null && command.speed() == null;
            case "seek" -> command.time() != null;
            case "speed" -> validSpeed(command.speed());
            case null, default -> false;
        };
        if (!valid) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid replay command");
    }

    private static boolean validSpeed(Double speed) {
        return speed != null && speed >= 0.125 && speed <= 4;
    }

    public record Create(String cohort, Long time, String birdId, Boolean includeWind, Double speed) {}
    public record PairTarget(UUID id, Long time, Long until) {}
    public record PairedCommand(String action, PairTarget left, PairTarget right, Long until, Double speed) {}
    public record PairedFrames(ReplaySession.Frame left, ReplaySession.Frame right) {}
}
