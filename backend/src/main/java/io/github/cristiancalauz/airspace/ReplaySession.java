package io.github.cristiancalauz.airspace;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.function.LongSupplier;

final class ReplaySession {
    static final double DEFAULT_SPEED = 1;
    private static final long FRAME_MILLIS = 65;
    private static final long HEARTBEAT_MILLIS = 5_000;
    private static final double REPLAY_MILLIS_PER_SECOND = Duration.ofDays(1).toMillis();

    private final UUID id = UUID.randomUUID();
    private final MigrationArchive archive;
    private final MigrationArchive.Bird bird;
    private final LongSupplier nanoTime;
    private final WindArchive wind;
    private final long start;
    private final long end;
    private long anchorTime;
    private long anchorNanos;
    private long lastActive;
    private long playbackEnd;
    private long revision;
    private long sequence;
    private double speed;
    private boolean playing;
    private boolean closed;
    private Thread writer;
    private long writerConnection;

    ReplaySession(MigrationArchive archive, MigrationArchive.Bird bird, Long initialTime, LongSupplier nanoTime) {
        this(archive, bird, initialTime, nanoTime, null, DEFAULT_SPEED);
    }

    ReplaySession(MigrationArchive archive, MigrationArchive.Bird bird, Long initialTime, LongSupplier nanoTime,
            WindArchive wind, double speed) {
        this.archive = archive;
        this.bird = bird;
        this.nanoTime = nanoTime;
        this.wind = wind;
        this.speed = speed;
        start = bird == null ? archive.catalogue().start() : bird.start();
        end = bird == null ? archive.catalogue().end() : bird.end();
        playbackEnd = end;
        long defaultTime = bird == null ? Math.round(start + (end - start) * 0.53) : start;
        anchorTime = initialTime == null ? defaultTime : clamp(initialTime);
        anchorNanos = nanoTime.getAsLong();
        lastActive = anchorNanos;
    }

    UUID id() {
        return id;
    }

    boolean covers(long from, long to) {
        return start <= from && to <= end;
    }

    synchronized State initialState() {
        return snapshot(nanoTime.getAsLong());
    }

    synchronized State apply(Command command) {
        if (closed) return null;
        return applyAt(command, nanoTime.getAsLong());
    }

    static PairedState applyTogether(ReplaySession left, Command leftCommand, ReplaySession right, Command rightCommand,
            LongSupplier nanoTime) {
        // Keep the lock order independent of the order in the request.
        var first = left.id.compareTo(right.id) < 0 ? left : right;
        var second = first == left ? right : left;
        synchronized (first) {
            synchronized (second) {
                if (left.closed || right.closed) return null;
                long now = nanoTime.getAsLong();
                return new PairedState(left.applyAt(leftCommand, now), right.applyAt(rightCommand, now));
            }
        }
    }

    private State applyAt(Command command, long now) {
        anchorTime = currentTime(now);
        anchorNanos = now;
        if (anchorTime == playbackEnd) playing = false;
        switch (command.action()) {
            case "play", "resume" -> {
                if (command.time() != null) {
                    anchorTime = clamp(command.time());
                } else if ("play".equals(command.action()) && anchorTime == end) {
                    anchorTime = start;
                }
                playbackEnd = command.until() == null ? end : clamp(command.until());
                playing = anchorTime < playbackEnd;
            }
            case "pause" -> playing = false;
            case "seek" -> {
                anchorTime = clamp(command.time());
                playing = false;
            }
            case "speed" -> speed = command.speed();
            default -> throw new IllegalArgumentException("Unknown replay command");
        }
        lastActive = now;
        revision++;
        notifyAll();
        return snapshot(now);
    }

    synchronized long attach(Thread thread) {
        if (closed) return 0;
        if (writer != null) writer.interrupt();
        writer = thread;
        lastActive = nanoTime.getAsLong();
        notifyAll();
        return ++writerConnection;
    }

    synchronized void detach(Thread thread) {
        if (writer == thread) {
            writer = null;
            lastActive = nanoTime.getAsLong();
            notifyAll();
        }
    }

    synchronized void stopStreaming(long connection) {
        if (writer != null && writerConnection == connection) detach(writer);
    }

    synchronized State next(Thread thread, long previousRevision) throws InterruptedException {
        if (closed || writer != thread) return null;
        if (revision == previousRevision) {
            long delay = playing ? FRAME_MILLIS : HEARTBEAT_MILLIS;
            long deadline = nanoTime.getAsLong() + Duration.ofMillis(delay).toNanos();
            while (!closed && writer == thread && revision == previousRevision) {
                long remaining = deadline - nanoTime.getAsLong();
                if (remaining <= 0) break;
                wait(Math.ceilDiv(remaining, 1_000_000));
            }
        }
        return closed || writer != thread ? null : snapshot(nanoTime.getAsLong());
    }

    synchronized boolean expire(long idleNanos) {
        if (writer == null && nanoTime.getAsLong() - lastActive >= idleNanos) {
            close();
        }
        return closed;
    }

    synchronized void close() {
        closed = true;
        if (writer != null) writer.interrupt();
        notifyAll();
    }

    Frame frame(State state) {
        return frame(state, null, null, null, null);
    }

    Frame frame(State state, String writer, Long writerConnection, Double writerWaitMs, Double writerElapsedMs) {
        var positions = bird == null ? archive.positionsAt(state.time())
                : Map.of(bird.id(), archive.positionAt(bird.id(), state.time()));
        WindArchive.Sample sample = null;
        if (wind != null && bird != null) {
            var position = positions.get(bird.id());
            if ("recorded".equals(position.phase()) || "estimated".equals(position.phase())) {
                var coordinates = position.coordinates();
                sample = wind.sampleAt(state.time(), coordinates.get(0), coordinates.get(1)).orElse(null);
            }
        }
        return new Frame(id, state.sequence(), state.revision(), state.time(), state.playing(), state.speed(),
                System.currentTimeMillis(), positions, writer, writerConnection, writerWaitMs, writerElapsedMs, sample);
    }

    private State snapshot(long now) {
        long time = currentTime(now);
        if (playing && time == playbackEnd) {
            anchorTime = playbackEnd;
            anchorNanos = now;
            playing = false;
        }
        return new State(++sequence, revision, time, playing, speed);
    }

    private long currentTime(long now) {
        if (!playing) return anchorTime;
        double elapsedSeconds = Math.max(0, now - anchorNanos) / 1_000_000_000.0;
        return Math.min(playbackEnd, anchorTime + Math.round(elapsedSeconds * speed * REPLAY_MILLIS_PER_SECOND));
    }

    private long clamp(long time) {
        return Math.max(start, Math.min(end, time));
    }

    record State(long sequence, long revision, long time, boolean playing, double speed) {}
    record PairedState(State left, State right) {}
    public record Command(String action, Long time, Double speed, Long until) {
        Command(String action, Long time, Double speed) {
            this(action, time, speed, null);
        }
    }
    public record Frame(UUID id, long sequence, long revision, long time, boolean playing, double speed,
            long emittedAt, Map<String, MigrationArchive.Position> positions,
            @JsonInclude(JsonInclude.Include.NON_NULL) String writer,
            @JsonInclude(JsonInclude.Include.NON_NULL) Long writerConnection,
            @JsonInclude(JsonInclude.Include.NON_NULL) Double writerWaitMs,
            @JsonInclude(JsonInclude.Include.NON_NULL) Double writerElapsedMs,
            @JsonInclude(JsonInclude.Include.NON_NULL) WindArchive.Sample wind) {}
}
