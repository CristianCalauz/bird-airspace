package io.github.cristiancalauz.airspace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.StringReader;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadPoolExecutor;

import org.junit.jupiter.api.Test;

class MigrationLibraryTest {
    @Test
    void sumsCoverageAcrossGroupsWithinTheSameSeason() throws IOException {
        var stork = new MigrationLibrary.Species("white-stork", "White stork", "storks", "Ciconia ciconia");
        var autumn = new MigrationLibrary.Season("autumn-2018", "Autumn 2018", "Autumn", "Western flyway", true, stork, "western-flyway", null);
        var spring = new MigrationLibrary.Season("spring-2016", "Spring 2016", "Spring", "Eastern flyway", false, stork, "eastern-flyway", null);
        var library = new MigrationLibrary(List.of(
                new MigrationLibrary.Dataset("first", "First", autumn, archive("bird-a", 1.1)),
                new MigrationLibrary.Dataset("more", "More", autumn, archive("bird-b", 1.2)),
                new MigrationLibrary.Dataset("east", "East", spring, archive("bird-a", 30.2))));

        assertEquals(List.of(new TrackCoverage.Cell(1, 40, 2)), library.coverage(autumn.id()).orElseThrow().cells());
        assertEquals(List.of(new TrackCoverage.Cell(30, 40, 1)), library.coverage(spring.id()).orElseThrow().cells());
        assertTrue(library.coverage("unknown").isEmpty());
        assertEquals(spring, library.cohorts().getLast().season());
    }

    @Test
    void sharesOneRankedSeasonResultAcrossGroupsAndOmitsPairsWithoutSamples() throws IOException {
        var stork = new MigrationLibrary.Species("white-stork", "White stork", "storks", "Ciconia ciconia");
        var autumn = new MigrationLibrary.Season("autumn", "Autumn", "Autumn", "Western flyway", false, stork, "western-flyway", null);
        var spring = new MigrationLibrary.Season("spring", "Spring", "Spring", "Eastern flyway", false, stork, "eastern-flyway", null);
        var workers = Executors.newSingleThreadExecutor();
        var startBuild = new CompletableFuture<Void>();
        try (var library = new MigrationLibrary(List.of(
                new MigrationLibrary.Dataset("first", "First", autumn, archive("bird-a", 1.0)),
                new MigrationLibrary.Dataset("more", "More", autumn, archive("bird-b", 1.05)),
                new MigrationLibrary.Dataset("south", "South", autumn, archive("bird-c", 1.3)),
                new MigrationLibrary.Dataset("late", "Late", autumn, archive("bird-d", 1.0, "2018-09-14T14:00:00Z")),
                new MigrationLibrary.Dataset("east", "East", spring, archive("bird-e", 1.0))), workers)) {
            workers.execute(startBuild::join);
            CompletableFuture<MigrationLibrary.PairAnalysis<SeasonPairs.Ranking>> first;
            CompletableFuture<MigrationLibrary.PairAnalysis<SeasonPairs.Ranking>> second;
            CompletableFuture<MigrationLibrary.PairAnalysis<SeasonPairs.Ranking>> bird;
            CompletableFuture<MigrationLibrary.PairAnalysis<SeasonPairs.DailyCounts>> days;
            CompletableFuture<MigrationLibrary.PairAnalysis<SeasonPairs.Recurrence>> recurrence;
            try {
                first = library.closestPairs(autumn.id(), null, null, null).orElseThrow().toCompletableFuture();
                second = library.closestPairs(autumn.id(), null, null, null).orElseThrow().toCompletableFuture();
                bird = library.closestPairs(autumn.id(), "more/bird-b", null, null).orElseThrow().toCompletableFuture();
                days = library.pairDays(autumn.id(), null, null, null).orElseThrow().toCompletableFuture();
                recurrence = library.pairRecurrence(autumn.id(), null, null, null, 10).orElseThrow().toCompletableFuture();
                assertFalse(first.isDone());
                assertFalse(bird.isDone());
                assertFalse(days.isDone());
                assertFalse(recurrence.isDone());
            } finally {
                startBuild.complete(null);
            }
            var built = first.join();
            var shared = second.join();
            var warm = library.closestPairs(autumn.id(), null, null, null).orElseThrow().toCompletableFuture().join();
            var ranking = built.data();
            assertSame(ranking, shared.data());
            assertSame(ranking, warm.data());
            assertEquals(MigrationLibrary.IndexAccess.BUILT, built.access());
            assertEquals(MigrationLibrary.IndexAccess.SHARED, shared.access());
            assertEquals(MigrationLibrary.IndexAccess.SHARED, bird.join().access());
            assertEquals(MigrationLibrary.IndexAccess.CACHED, warm.access());
            assertEquals(built.buildMs(), shared.buildMs());
            assertEquals(built.buildMs(), bird.join().buildMs());
            assertEquals(built.buildMs(), warm.buildMs());
            var daily = days.join();
            assertEquals(MigrationLibrary.IndexAccess.SHARED, daily.access());
            assertEquals(built.buildMs(), daily.buildMs());
            assertTrue(built.buildMs() >= 0 && warm.analysisMs() >= 0);
            assertEquals(new SeasonPairs.DailyCounts(6, List.of(
                    new SeasonPairs.DayCounts("2018-09-12", 3, 0, 1, 3),
                    new SeasonPairs.DayCounts("2018-09-13", 0, 0, 0, 0),
                    new SeasonPairs.DayCounts("2018-09-14", 0, 0, 0, 0))), daily.data());
            assertEquals(4, ranking.birdCount());
            assertEquals(6, ranking.pairCount());
            assertEquals(List.of("first/bird-a:more/bird-b", "more/bird-b:south/bird-c", "first/bird-a:south/bird-c"),
                    ranking.pairs().stream().map(pair -> pair.left() + ":" + pair.right()).toList());
            var nearest = ranking.pairs().getFirst();
            var repeated = recurrence.join();
            assertEquals(MigrationLibrary.IndexAccess.SHARED, repeated.access());
            assertEquals(built.buildMs(), repeated.buildMs());
            assertEquals(new SeasonPairs.Recurrence(10, 6, List.of(new SeasonPairs.RecurringPair(nearest, 1, 1))), repeated.data());
            assertEquals(Instant.parse("2018-09-12T14:00:00Z").toEpochMilli(), nearest.time());
            assertEquals(0, nearest.day());
            assertFalse(nearest.estimated());
            assertEquals(new SeasonPairs.Ranking(4, 3, ranking.pairs().subList(0, 2)), bird.join().data());
            assertEquals(new SeasonPairs.Ranking(4, 3, List.of()),
                    library.closestPairs(autumn.id(), "late/bird-d", null, null).orElseThrow().toCompletableFuture().join().data());
            assertTrue(library.closestPairs("unknown", null, null, null).isEmpty());
            assertTrue(library.closestPairs(autumn.id(), "east/bird-e", null, null).isEmpty());
            assertTrue(library.closestPairs(autumn.id(), "more/bird-c", null, null).isEmpty());
            assertEquals(new SeasonPairs.Ranking(1, 0, List.of()),
                    library.closestPairs(spring.id(), "east/bird-e", null, null).orElseThrow().toCompletableFuture().join().data());
        }
    }

    @Test
    void sharesOneCrossingBatchPerSeasonAndDirectionAcrossRequests() throws IOException {
        var stork = new MigrationLibrary.Species("white-stork", "White stork", "storks", "Ciconia ciconia");
        var autumn = new MigrationLibrary.Season("autumn", "Autumn", "Autumn", "Western flyway", false, stork, "western-flyway", null);
        var spring = new MigrationLibrary.Season("spring", "Spring", "Spring", "Eastern flyway", false, stork, "eastern-flyway", null);
        var crossing = TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                bird-a,Bird A,2018-09-12T14:00:00Z,-4,39
                bird-a,Bird A,2018-09-12T15:00:00Z,-3,38
                bird-a,Bird A,2018-09-12T23:00:00Z,-3,36
                bird-a,Bird A,2018-09-13T00:00:00Z,-2,24.5
                """)).archive();
        var workers = (ThreadPoolExecutor) Executors.newFixedThreadPool(2);
        var startBuild = new CompletableFuture<Void>();
        try (var library = new MigrationLibrary(List.of(
                new MigrationLibrary.Dataset("first", "First", autumn, crossing),
                new MigrationLibrary.Dataset("more", "More", autumn, archive("bird-a", 1.2)),
                new MigrationLibrary.Dataset("east", "East", spring, crossing)), workers)) {
            workers.execute(startBuild::join);
            workers.execute(startBuild::join);
            CompletableFuture<List<MigrationLibrary.CrossingTrack>> first;
            CompletableFuture<List<MigrationLibrary.CrossingTrack>> second;
            CompletableFuture<List<MigrationLibrary.CrossingTrack>> measured;
            CompletableFuture<List<MigrationLibrary.CrossingTrack>> sharedMeasurements;
            try {
                first = library.seasonCrossings(autumn.id(), false, List.of(), false).orElseThrow().toCompletableFuture();
                second = library.seasonCrossings(autumn.id(), false, List.of(), false).orElseThrow().toCompletableFuture();
                measured = library.seasonCrossings(autumn.id(), false, List.of(), true).orElseThrow().toCompletableFuture();
                sharedMeasurements = library.seasonCrossings(autumn.id(), false, List.of(), true).orElseThrow().toCompletableFuture();
                assertFalse(first.isDone());
                assertFalse(measured.isDone());
                assertEquals(4, workers.getQueue().size());
                assertTrue(library.seasonCrossings("unknown", false, List.of(), true).isEmpty());
            } finally {
                startBuild.complete(null);
            }
            var built = first.join();
            assertSame(built, second.join());
            assertSame(built, library.seasonCrossings(autumn.id(), false, List.of(), false).orElseThrow().toCompletableFuture().join());
            var measuredTracks = measured.join();
            assertSame(measuredTracks, sharedMeasurements.join());
            assertSame(measuredTracks, library.seasonCrossings(autumn.id(), false, List.of(), true).orElseThrow().toCompletableFuture().join());
            assertEquals(List.of("first/bird-a", "more/bird-a"), built.stream().map(MigrationLibrary.CrossingTrack::track).toList());
            assertEquals(new JourneyAnalysis.Crossing(Instant.parse("2018-09-12T15:00:00Z").toEpochMilli(), -3, false),
                    built.getFirst().crossings().get(1).crossing());
            assertNull(built.getLast().crossings().get(1).crossing());
            var plainFinish = built.getFirst().crossings().get(2);
            assertNull(plainFinish.legFromPrevious());
            var measuredFinish = measuredTracks.getFirst().crossings().get(2);
            assertEquals(plainFinish.crossing(), measuredFinish.crossing());
            var fullLeg = crossing.latitudeCrossings("bird-a", false, List.of(), true).orElseThrow().get(2).legFromPrevious();
            assertEquals(new MigrationLibrary.SeasonLeg(fullLeg.km(), 3_600_000L, 1), measuredFinish.legFromPrevious());
            assertNull(measuredTracks.getLast().crossings().get(2).legFromPrevious());
            var north = library.seasonCrossings(autumn.id(), true, List.of(), true).orElseThrow().toCompletableFuture().join();
            assertNull(north.getFirst().crossings().get(2).crossing());
            var custom = library.seasonCrossings(autumn.id(), false, List.of(38.0), true).orElseThrow().toCompletableFuture().join();
            assertEquals(List.of(built.getFirst().crossings().get(1)), custom.getFirst().crossings());
            assertEquals(List.of(new MigrationLibrary.SeasonCrossing(38, null, null)), custom.getLast().crossings());
            var customLeg = library.seasonCrossings(autumn.id(), false, List.of(38.0, 24.5), true).orElseThrow().toCompletableFuture().join();
            assertEquals(List.of(built.getFirst().crossings().get(1), measuredFinish), customLeg.getFirst().crossings());
        }
    }

    @Test
    void ranksInclusiveUtcDatesFromTheSameSeasonIndex() throws IOException {
        var stork = new MigrationLibrary.Species("white-stork", "White stork", "storks", "Ciconia ciconia");
        var autumn = new MigrationLibrary.Season("autumn", "Autumn", "Autumn", "Western flyway", false, stork, "western-flyway", null);
        var tracks = TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                bird-a,Bird A,2018-09-12T23:59:59.999Z,1.0,40.1
                bird-a,Bird A,2018-09-13T12:00:00Z,1.0,40.1
                bird-b,Bird B,2018-09-12T23:59:59.999Z,1.05,40.1
                bird-b,Bird B,2018-09-13T12:00:00Z,1.2,40.1
                """)).archive();
        try (var library = new MigrationLibrary(List.of(new MigrationLibrary.Dataset("first", "First", autumn, tracks)))) {
            var firstDay = LocalDate.parse("2018-09-12");
            var secondDay = firstDay.plusDays(1);
            var full = library.closestPairs(autumn.id(), null, null, null).orElseThrow().toCompletableFuture().join().data();
            var first = library.closestPairs(autumn.id(), null, firstDay, firstDay).orElseThrow().toCompletableFuture().join().data();
            var second = library.closestPairs(autumn.id(), "first/bird-b", secondDay, null).orElseThrow().toCompletableFuture().join().data();

            assertEquals(full.pairs(), first.pairs());
            assertEquals(Instant.parse("2018-09-12T23:59:59.999Z").toEpochMilli(), first.pairs().getFirst().time());
            assertEquals(Instant.parse("2018-09-13T12:00:00Z").toEpochMilli(), second.pairs().getFirst().time());
            assertEquals(1, second.pairs().getFirst().day());
            assertTrue(second.pairs().getFirst().km() > first.pairs().getFirst().km());
            assertEquals(first, library.closestPairs(autumn.id(), null, null, firstDay).orElseThrow().toCompletableFuture().join().data());
            var empty = library.closestPairs(autumn.id(), "first/bird-b", null, firstDay.minusDays(1))
                    .orElseThrow().toCompletableFuture().join().data();
            assertEquals(1, empty.pairCount());
            assertTrue(empty.pairs().isEmpty());
            assertSame(full, library.closestPairs(autumn.id(), null, null, null).orElseThrow().toCompletableFuture().join().data());
            var selectedDay = library.pairDays(autumn.id(), "first/bird-b", secondDay, secondDay.plusYears(2))
                    .orElseThrow().toCompletableFuture().join().data();
            assertEquals(new SeasonPairs.DailyCounts(1, List.of(
                    new SeasonPairs.DayCounts("2018-09-13", 1, 0, 0, 1))), selectedDay);
            var closest = first.pairs().getFirst();
            var atBoundary = library.pairRecurrence(autumn.id(), "first/bird-b", firstDay, secondDay, closest.km())
                    .orElseThrow().toCompletableFuture().join().data();
            assertEquals(new SeasonPairs.Recurrence(closest.km(), 1,
                    List.of(new SeasonPairs.RecurringPair(closest, 1, 2))), atBoundary);
            var twice = library.pairRecurrence(autumn.id(), null, null, null, 100)
                    .orElseThrow().toCompletableFuture().join().data();
            assertEquals(new SeasonPairs.Recurrence(100, 1, List.of(new SeasonPairs.RecurringPair(closest, 2, 2))), twice);
        }
    }

    @Test
    void pairHistoryBreaksRunsAtGapsAndFartherSamples() throws IOException {
        var stork = new MigrationLibrary.Species("white-stork", "White stork", "storks", "Ciconia ciconia");
        var autumn = new MigrationLibrary.Season("autumn", "Autumn", "Autumn", "Western flyway", false, stork, "western-flyway", null);
        var tracks = TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                bird-a,Bird A,2018-09-07T14:00:00Z,1.0,40.1
                bird-a,Bird A,2018-09-08T14:00:00Z,1.0,40.1
                bird-a,Bird A,2018-09-09T14:00:00Z,1.0,40.1
                bird-a,Bird A,2018-09-10T14:00:00Z,1.0,40.1
                bird-a,Bird A,2018-09-11T14:00:00Z,1.0,40.1
                bird-a,Bird A,2018-09-12T14:00:00Z,1.0,40.1
                bird-a,Bird A,2018-09-13T14:00:00Z,1.0,40.1
                bird-b,Bird B,2018-09-07T14:00:00Z,1.01,40.1
                bird-b,Bird B,2018-09-08T14:00:00Z,1.01,40.1
                bird-b,Bird B,2018-09-10T14:00:00Z,1.01,40.1
                bird-b,Bird B,2018-09-11T14:00:00Z,1.3,40.1
                bird-b,Bird B,2018-09-12T14:00:00Z,1.01,40.1
                bird-b,Bird B,2018-09-13T14:00:00Z,1.01,40.1
                """)).archive();
        try (var library = new MigrationLibrary(List.of(new MigrationLibrary.Dataset("first", "First", autumn, tracks)))) {
            var history = library.pairHistory(autumn.id(), "first/bird-a", "first/bird-b", null, null, 10)
                    .orElseThrow().toCompletableFuture().join().data();
            assertEquals(7, history.days().size());
            assertEquals(2, history.longestRun());
            assertEquals(List.of(true, true, false, true, false, true, true),
                    history.days().stream().map(SeasonPairs.PairDay::close).toList());
            assertNull(history.days().get(2).sample());
            assertTrue(history.days().get(4).sample().km() > 10);
            assertEquals(4, history.days().get(4).sample().day());

            var clipped = library.pairHistory(autumn.id(), "first/bird-b", "first/bird-a",
                    LocalDate.parse("2018-09-08"), LocalDate.parse("2018-09-12"), 10)
                    .orElseThrow().toCompletableFuture().join().data();
            assertEquals(1, clipped.longestRun());
            assertEquals(history.days().subList(1, 6), clipped.days());
            assertTrue(library.pairHistory(autumn.id(), "first/bird-a", "no/bird", null, null, 10).isEmpty());
        }
    }

    private static MigrationArchive archive(String id, double longitude) throws IOException {
        return archive(id, longitude, "2018-09-12T14:00:00Z");
    }

    private static MigrationArchive archive(String id, double longitude, String timestamp) throws IOException {
        return TrackImporter.read(new StringReader("bird_id,name,timestamp,longitude,latitude\n"
                + id + ",Bird," + timestamp + "," + longitude + ",40.1\n")).archive();
    }
}
