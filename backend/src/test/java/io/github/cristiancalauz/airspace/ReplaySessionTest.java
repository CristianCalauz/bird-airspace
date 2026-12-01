package io.github.cristiancalauz.airspace;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.StringReader;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;

class ReplaySessionTest {
    private static final long DAY = Duration.ofDays(1).toMillis();

    @Test
    void appliesCommandsInOrderAndKeepsReplayClocksIndependent() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var now = new AtomicLong();
        var first = new ReplaySession(archive, null, start, now::get);
        var second = new ReplaySession(archive, null, start, now::get);
        var started = first.apply(command("play"));
        now.set(Duration.ofMillis(500).toNanos());
        var paused = first.apply(command("pause"));

        assertThat(paused.time()).isEqualTo(start + DAY / 2);
        assertThat(paused.playing()).isFalse();
        assertThat(paused.revision()).isEqualTo(started.revision() + 1);
        assertThat(paused.sequence()).isGreaterThan(started.sequence());
        assertThat(second.initialState().time()).isEqualTo(start);

        var sought = first.apply(new ReplaySession.Command("seek", Long.MAX_VALUE, null));
        assertThat(sought.time()).isEqualTo(archive.catalogue().end());
        assertThat(first.apply(command("play")).time()).isEqualTo(start);
    }

    @Test
    void returnsObservedEstimatedAndLastKnownPositions() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var session = new ReplaySession(archive, null, start, () -> 0);

        assertThat(session.frame(session.initialState()).positions().get("stork").phase()).isEqualTo("recorded");
        var midpoint = start + Duration.ofHours(1).toMillis();
        var between = session.frame(session.apply(new ReplaySession.Command("seek", midpoint, null)));
        assertThat(between.positions().get("stork").phase()).isEqualTo("estimated");
        assertThat(between.positions().get("stork").coordinates()).containsExactly(6.0, 47.0);
        var missing = session.frame(session.apply(new ReplaySession.Command("seek", start + DAY, null)));
        assertThat(missing.positions().get("stork").phase()).isEqualTo("gap");
        assertThat(missing.positions().get("stork").lastFix().time()).isEqualTo(start + Duration.ofHours(2).toMillis());
    }

    @Test
    void expiresDetachedSessionsAndRejectsLateCommands() throws IOException {
        var now = new AtomicLong();
        var session = new ReplaySession(archive(), null, null, now::get);
        Thread writer = Thread.currentThread();
        assertThat(session.attach(writer)).isEqualTo(1L);
        now.set(Duration.ofMinutes(3).toNanos());
        long idle = Duration.ofMinutes(2).toNanos();
        assertThat(session.expire(idle)).isFalse();
        session.detach(writer);
        now.addAndGet(idle);
        assertThat(session.expire(idle)).isTrue();
        assertThat(session.apply(command("play"))).isNull();
        assertThat(session.attach(writer)).isZero();
    }

    @Test
    void writerAttachmentsAdvanceIndependentlyOfTheClockAndOtherSessions() throws IOException, InterruptedException {
        var archive = archive();
        var session = new ReplaySession(archive, null, null, () -> 0);
        var partner = new ReplaySession(archive, null, null, () -> 0);
        var initialWriter = Thread.ofVirtual().unstarted(() -> {});
        var replacementWriter = Thread.ofVirtual().unstarted(() -> {});
        var partnerWriter = Thread.ofVirtual().unstarted(() -> {});
        assertThat(session.attach(initialWriter)).isEqualTo(1L);
        assertThat(partner.attach(partnerWriter)).isEqualTo(1L);
        var before = session.next(initialWriter, -1);

        assertThat(session.attach(replacementWriter)).isEqualTo(2L);
        session.detach(initialWriter);
        assertThat(session.next(initialWriter, -1)).isNull();
        var after = session.next(replacementWriter, -1);
        assertThat(after.revision()).isEqualTo(before.revision());
        assertThat(after.time()).isEqualTo(before.time());
        assertThat(after.sequence()).isGreaterThan(before.sequence());
        assertThat(partner.next(partnerWriter, -1)).isNotNull();

        session.stopStreaming(1);
        assertThat(session.next(replacementWriter, -1)).isNotNull();
        session.stopStreaming(2);
        assertThat(session.next(replacementWriter, -1)).isNull();
        assertThat(session.attach(replacementWriter)).isEqualTo(3L);
        assertThat(session.next(replacementWriter, -1).time()).isEqualTo(before.time());
    }

    @Test
    void aWriterResumingAfterSeveralSeeksReadsTheCurrentSnapshot() throws IOException, InterruptedException {
        var archive = archive();
        var session = new ReplaySession(archive, null, null, () -> 0);
        var writer = Thread.currentThread();
        session.attach(writer);
        var initial = session.next(writer, -1);
        var discarded = session.apply(new ReplaySession.Command("seek", archive.catalogue().start(), null));
        var latest = session.apply(new ReplaySession.Command("seek", archive.catalogue().end(), null));

        var resumed = session.next(writer, initial.revision());
        assertThat(resumed.revision()).isEqualTo(latest.revision()).isGreaterThan(discarded.revision());
        assertThat(resumed.time()).isEqualTo(archive.catalogue().end());
        session.detach(writer);
    }

    @Test
    void aBirdReplayStartsAndStopsAtItsOwnFixesAndStreamsOnlyThatBird() throws IOException {
        var archive = TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                first,First,2018-09-01T00:00:00Z,5,47
                first,First,2018-09-04T00:00:00Z,8,47
                short,Short,2018-09-02T00:00:00Z,4,47
                short,Short,2018-09-02T02:00:00Z,6,47
                """)).archive();
        var bird = archive.bird("short").orElseThrow();
        var now = new AtomicLong();
        var replay = new ReplaySession(archive, bird, null, now::get);
        var initial = replay.frame(replay.initialState());

        assertThat(initial.time()).isEqualTo(bird.start());
        assertThat(initial.positions()).containsOnlyKeys(bird.id());
        assertThat(initial.positions().get(bird.id()).phase()).isEqualTo("recorded");
        assertThat(replay.apply(new ReplaySession.Command("seek", Long.MIN_VALUE, null)).time()).isEqualTo(bird.start());

        replay.apply(command("play"));
        now.set(Duration.ofSeconds(1).toNanos());
        var ended = replay.frame(replay.initialState());
        assertThat(ended.time()).isEqualTo(bird.end());
        assertThat(ended.playing()).isFalse();
        assertThat(ended.positions()).containsOnlyKeys(bird.id());
        assertThat(ended.positions().get(bird.id()).lastFix().time()).isEqualTo(bird.end());
        assertThat(replay.apply(command("play")).time()).isEqualTo(bird.start());
    }

    @Test
    void playbackCanStartAtAnExplicitTimeAndHonoursTheEndOfTheRoute() throws IOException {
        var archive = archive();
        var bird = archive.bird("stork").orElseThrow();
        var now = new AtomicLong();
        var replay = new ReplaySession(archive, bird, null, now::get);
        long midpoint = bird.start() + DAY;

        var started = replay.apply(new ReplaySession.Command("play", midpoint, null));
        assertThat(started.time()).isEqualTo(midpoint);
        assertThat(started.playing()).isTrue();
        now.set(Duration.ofMillis(500).toNanos());
        assertThat(replay.initialState().time()).isEqualTo(midpoint + DAY / 2);

        var ended = replay.apply(new ReplaySession.Command("play", Long.MAX_VALUE, null));
        assertThat(ended.time()).isEqualTo(bird.end());
        assertThat(ended.playing()).isFalse();
        assertThat(replay.apply(command("play")).time()).isEqualTo(bird.start());
    }

    @Test
    void pairedPlaybackAnchorsBothClocksAtTheSameMonotonicTime() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var now = new AtomicLong();
        var samples = new AtomicInteger();
        var first = new ReplaySession(archive, null, start, now::get);
        var second = new ReplaySession(archive, null, start, now::get);
        long offset = DAY / 4;

        var started = ReplaySession.applyTogether(first, new ReplaySession.Command("play", start, null),
                second, new ReplaySession.Command("play", start + offset, null), () -> samples.getAndIncrement());
        assertThat(samples.get()).isEqualTo(1);
        assertThat(started.left().time()).isEqualTo(start);
        assertThat(started.right().time()).isEqualTo(start + offset);

        now.set(Duration.ofMillis(500).toNanos());
        var stopped = ReplaySession.applyTogether(first, command("pause"), second, command("pause"), now::get);
        assertThat(stopped.left().time()).isEqualTo(start + DAY / 2);
        assertThat(stopped.right().time() - stopped.left().time()).isEqualTo(offset);
        assertThat(stopped.left().playing()).isFalse();
        assertThat(stopped.right().playing()).isFalse();
    }

    @Test
    void resumingTwoClocksKeepsTheirCurrentPositionsAndLeavesAFinishedRouteAtItsEnd() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        long end = archive.catalogue().end();
        var now = new AtomicLong();
        var samples = new AtomicInteger();
        var first = new ReplaySession(archive, null, start, now::get);
        var second = new ReplaySession(archive, null, end - DAY / 2, now::get);
        first.apply(command("play"));
        now.set(Duration.ofMillis(250).toNanos());

        var resume = command("resume");
        var started = ReplaySession.applyTogether(first, resume, second, resume, () -> {
            samples.incrementAndGet();
            return now.get();
        });
        assertThat(samples.get()).isEqualTo(1);
        assertThat(started.left().time()).isEqualTo(start + DAY / 4);
        assertThat(started.right().time()).isEqualTo(end - DAY / 2);
        assertThat(started.left().playing()).isTrue();
        assertThat(started.right().playing()).isTrue();

        now.set(Duration.ofSeconds(1).toNanos());
        var resumed = ReplaySession.applyTogether(first, resume, second, resume, now::get);
        assertThat(resumed.left().time()).isEqualTo(start + DAY);
        assertThat(resumed.left().playing()).isTrue();
        assertThat(resumed.right().time()).isEqualTo(end);
        assertThat(resumed.right().playing()).isFalse();
    }

    @Test
    void pairedPlaybackCanStopAtTheSameUtcTimeAndThenResumeIndependently() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var now = new AtomicLong();
        var first = new ReplaySession(archive, null, start, now::get);
        var second = new ReplaySession(archive, null, start + DAY, now::get);
        long sharedStart = start + DAY / 2;
        long sharedEnd = sharedStart + DAY / 2;
        var play = new ReplaySession.Command("play", sharedStart, null, sharedEnd);
        ReplaySession.applyTogether(first, play, second, play, now::get);
        now.set(Duration.ofMillis(250).toNanos());
        assertThat(first.initialState().time()).isEqualTo(sharedStart + DAY / 4);
        assertThat(second.initialState().time()).isEqualTo(sharedStart + DAY / 4);

        now.set(Duration.ofSeconds(1).toNanos());
        var leftEnd = first.initialState();
        var rightEnd = second.initialState();
        assertThat(leftEnd.time()).isEqualTo(sharedEnd);
        assertThat(rightEnd.time()).isEqualTo(sharedEnd);
        assertThat(leftEnd.playing()).isFalse();
        assertThat(rightEnd.playing()).isFalse();

        first.apply(command("play"));
        now.set(Duration.ofMillis(1250).toNanos());
        assertThat(first.initialState().time()).isEqualTo(sharedEnd + DAY / 4);
        assertThat(second.initialState().time()).isEqualTo(sharedEnd);
    }

    @Test
    void pairedPlaybackStopsEachSessionAtItsOwnEnd() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var now = new AtomicLong();
        var first = new ReplaySession(archive, null, start, now::get);
        var second = new ReplaySession(archive, null, start, now::get);
        long firstEnd = start + DAY / 2;
        long secondEnd = start + DAY;

        var started = ReplaySession.applyTogether(first, new ReplaySession.Command("play", start + DAY / 4, null, firstEnd),
                second, new ReplaySession.Command("play", start + DAY / 2, null, secondEnd), now::get);
        assertThat(started.left().time()).isEqualTo(start + DAY / 4);
        assertThat(started.right().time()).isEqualTo(start + DAY / 2);

        now.set(Duration.ofMillis(250).toNanos());
        var firstFinished = first.initialState();
        var secondAdvancing = second.initialState();
        assertThat(firstFinished.time()).isEqualTo(firstEnd);
        assertThat(firstFinished.playing()).isFalse();
        assertThat(secondAdvancing.time()).isEqualTo(start + 3 * DAY / 4);
        assertThat(secondAdvancing.playing()).isTrue();

        now.set(Duration.ofSeconds(1).toNanos());
        var secondFinished = second.initialState();
        assertThat(secondFinished.time()).isEqualTo(secondEnd);
        assertThat(secondFinished.playing()).isFalse();
        assertThat(first.initialState().time()).isEqualTo(firstEnd);
    }

    @Test
    void pairedSpeedUsesOneClockSampleAndKeepsEachPlaybackBound() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var now = new AtomicLong();
        var first = new ReplaySession(archive, null, start, now::get, null, 0.25);
        var second = new ReplaySession(archive, null, start + DAY / 4, now::get, null, 0.25);
        long firstEnd = start + DAY / 4;
        long secondEnd = start + 3 * DAY / 4;
        first.apply(new ReplaySession.Command("play", start, null, firstEnd));
        second.apply(new ReplaySession.Command("play", start + DAY / 4, null, secondEnd));

        now.set(Duration.ofMillis(500).toNanos());
        var samples = new AtomicInteger();
        var faster = new ReplaySession.Command("speed", null, 0.5);
        var changed = ReplaySession.applyTogether(first, faster, second, faster, () -> {
            samples.incrementAndGet();
            return now.get();
        });
        assertThat(samples).hasValue(1);
        assertThat(changed.left().speed()).isEqualTo(0.5);
        assertThat(changed.right().speed()).isEqualTo(0.5);
        assertThat(changed.left().time()).isEqualTo(start + DAY / 8);
        assertThat(changed.right().time()).isEqualTo(start + 3 * DAY / 8);
        assertThat(changed.left().playing()).isTrue();
        assertThat(changed.right().playing()).isTrue();

        now.set(Duration.ofMillis(750).toNanos());
        assertThat(first.initialState().time()).isEqualTo(firstEnd);
        assertThat(first.initialState().playing()).isFalse();
        assertThat(second.initialState().time()).isEqualTo(start + DAY / 2);
        assertThat(second.initialState().playing()).isTrue();
        now.set(Duration.ofMillis(1_250).toNanos());
        assertThat(second.initialState().time()).isEqualTo(secondEnd);
        assertThat(second.initialState().playing()).isFalse();

        var slower = new ReplaySession.Command("speed", null, 0.125);
        var finished = ReplaySession.applyTogether(first, slower, second, slower, now::get);
        assertThat(finished.left().time()).isEqualTo(firstEnd);
        assertThat(finished.right().time()).isEqualTo(secondEnd);
        assertThat(finished.left().playing()).isFalse();
        assertThat(finished.right().playing()).isFalse();
    }

    @Test
    void aClosedSessionLeavesItsPartnerUntouched() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var first = new ReplaySession(archive, null, start, () -> 0);
        var second = new ReplaySession(archive, null, start, () -> 0);
        var initial = first.initialState();
        second.close();

        assertThat(ReplaySession.applyTogether(first, command("play"), second, command("play"), () -> 0)).isNull();
        var current = first.initialState();
        assertThat(current.time()).isEqualTo(initial.time());
        assertThat(current.revision()).isEqualTo(initial.revision());
        assertThat(current.playing()).isFalse();
    }

    @Test
    void overlappingPairsInOppositeOrderCompleteOnVirtualThreads() throws IOException, InterruptedException {
        var archive = archive();
        var first = new ReplaySession(archive, null, null, () -> 0);
        var second = new ReplaySession(archive, null, null, () -> 0);
        var completed = new AtomicInteger();
        var pause = command("pause");

        var a = Thread.startVirtualThread(() -> pausePair(first, second, pause, completed));
        var b = Thread.startVirtualThread(() -> pausePair(second, first, pause, completed));
        assertThat(a.join(Duration.ofSeconds(3))).isTrue();
        assertThat(b.join(Duration.ofSeconds(3))).isTrue();
        assertThat(completed.get()).isEqualTo(200);
        assertThat(first.initialState().revision()).isEqualTo(200);
        assertThat(second.initialState().revision()).isEqualTo(200);
    }

    private static void pausePair(ReplaySession left, ReplaySession right, ReplaySession.Command pause, AtomicInteger completed) {
        for (int index = 0; index < 100; index++) {
            if (ReplaySession.applyTogether(left, pause, right, pause, () -> 0) != null) completed.incrementAndGet();
        }
    }

    private static ReplaySession.Command command(String action) {
        return new ReplaySession.Command(action, null, null);
    }

    private static MigrationArchive archive() throws IOException {
        return TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                stork,Stork,2018-09-01T00:00:00Z,5,47
                stork,Stork,2018-09-01T02:00:00Z,7,47
                stork,Stork,2018-09-03T00:00:00Z,8,47
                """)).archive();
    }
}
