package io.github.cristiancalauz.airspace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.StringReader;
import java.time.Instant;
import java.util.List;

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
        try (var library = new MigrationLibrary(List.of(
                new MigrationLibrary.Dataset("first", "First", autumn, archive("bird-a", 1.0)),
                new MigrationLibrary.Dataset("more", "More", autumn, archive("bird-b", 1.05)),
                new MigrationLibrary.Dataset("south", "South", autumn, archive("bird-c", 1.3)),
                new MigrationLibrary.Dataset("late", "Late", autumn, archive("bird-d", 1.0, "2018-09-14T14:00:00Z")),
                new MigrationLibrary.Dataset("east", "East", spring, archive("bird-e", 1.0))))) {
            var first = library.closestPairs(autumn.id()).orElseThrow().toCompletableFuture();
            var second = library.closestPairs(autumn.id()).orElseThrow().toCompletableFuture();
            var ranking = first.join();
            assertSame(ranking, second.join());
            assertEquals(4, ranking.birdCount());
            assertEquals(6, ranking.pairCount());
            assertEquals(List.of("first/bird-a:more/bird-b", "more/bird-b:south/bird-c", "first/bird-a:south/bird-c"),
                    ranking.pairs().stream().map(pair -> pair.left() + ":" + pair.right()).toList());
            var nearest = ranking.pairs().getFirst();
            assertEquals(Instant.parse("2018-09-12T14:00:00Z").toEpochMilli(), nearest.time());
            assertEquals(0, nearest.day());
            assertFalse(nearest.estimated());
            assertTrue(library.closestPairs("unknown").isEmpty());
            assertEquals(List.of(), library.closestPairs(spring.id()).orElseThrow().toCompletableFuture().join().pairs());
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
