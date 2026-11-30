package io.github.cristiancalauz.airspace;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.StringReader;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;

class ReplaySessionTest {
    private static final long DAY = Duration.ofDays(1).toMillis();

    @Test
    void appliesCommandsInOrderAndKeepsReplayClocksIndependent() throws IOException {
        var archive = archive();
        long start = archive.catalogue().start();
        var now = new AtomicLong();
        var first = new ReplaySession(archive, start, now::get);
        var second = new ReplaySession(archive, start, now::get);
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
        var session = new ReplaySession(archive, start, () -> 0);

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
        var session = new ReplaySession(archive(), null, now::get);
        Thread writer = Thread.currentThread();
        assertThat(session.attach(writer)).isTrue();
        now.set(Duration.ofMinutes(3).toNanos());
        long idle = Duration.ofMinutes(2).toNanos();
        assertThat(session.expire(idle)).isFalse();
        session.detach(writer);
        now.addAndGet(idle);
        assertThat(session.expire(idle)).isTrue();
        assertThat(session.apply(command("play"))).isNull();
    }

    @Test
    void aWriterResumingAfterSeveralSeeksReadsTheCurrentSnapshot() throws IOException, InterruptedException {
        var archive = archive();
        var session = new ReplaySession(archive, null, () -> 0);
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
