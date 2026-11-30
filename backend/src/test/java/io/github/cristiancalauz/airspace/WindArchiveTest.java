package io.github.cristiancalauz.airspace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.StringReader;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

class WindArchiveTest {
    private static final String HEADER = "day,longitude,latitude,eastward_ms,northward_ms\n";
    private static final LocalDate FIRST_DAY = LocalDate.of(2018, 9, 12);

    @Test
    void projectsTheFirstQualifyingSegmentAndKeepsGapsForUnusableDays() throws IOException {
        var archive = WindArchive.read(new StringReader(HEADER + """
                2018-09-12,0,0,3,4
                2018-09-13,0,0,3,-4
                2018-09-14,0,0,3,4
                2018-09-15,0,0,3,4
                2018-09-16,0,0,0,4
                """));
        long start = Instant.parse("2018-09-12T00:00:00Z").toEpochMilli();
        long hour = 3_600_000L;
        long day = 24 * hour;
        var samples = archive.alongTrack(List.of(
                new MigrationArchive.Observation(start, 0, 0),
                new MigrationArchive.Observation(start + hour, 0.04, 0),
                new MigrationArchive.Observation(start + 7 * hour, 0.20, 0),
                new MigrationArchive.Observation(start + day + hour, 0.20, 0),
                new MigrationArchive.Observation(start + day + 2 * hour, 0.20, 0.20),
                new MigrationArchive.Observation(start + 2 * day + hour, 0, 0),
                new MigrationArchive.Observation(start + 2 * day + 8 * hour, 0.20, 0),
                new MigrationArchive.Observation(start + 2 * day + 23 * hour, 0.20, 0),
                new MigrationArchive.Observation(start + 3 * day, 4, 0),
                new MigrationArchive.Observation(start + 3 * day + hour, 4.20, 0),
                new MigrationArchive.Observation(start + 3 * day + 2 * hour, 0, 0),
                new MigrationArchive.Observation(start + 3 * day + 3 * hour, 0.20, 0),
                new MigrationArchive.Observation(start + 4 * day, 0, 0),
                new MigrationArchive.Observation(start + 4 * day + hour, 0.20, 0)), 6 * hour).points();

        assertEquals(List.of(start + hour, start + day + hour, start + 4 * day),
                samples.stream().map(WindArchive.AlongTrackPoint::time).toList());
        assertEquals(start + 7 * hour, samples.getFirst().to());
        assertEquals(3, samples.get(0).alongTrackMs(), 1e-12);
        assertEquals(-4, samples.get(1).alongTrackMs(), 1e-12);
        assertEquals(0, samples.get(2).alongTrackMs(), 1e-12);
        assertFalse(samples.get(0).gapBefore());
        assertFalse(samples.get(1).gapBefore());
        assertTrue(samples.get(2).gapBefore());
    }

    @Test
    void keepsSeparateImmutableFieldsForTheSameGridPointOnDifferentDays() throws IOException {
        var archive = WindArchive.read(new StringReader(HEADER + """
                2018-09-12,-5.0,35.0,3.250,-4.000
                2018-09-13,-5.0,35.0,-2.750,5.500
                """));
        var first = archive.field(FIRST_DAY).orElseThrow();
        assertEquals(new WindArchive.Field(FIRST_DAY, 850, 2.5,
                List.of(new WindArchive.Vector(-5, 35, 3.25, -4))), first);
        assertEquals(List.of(new WindArchive.Vector(-5, 35, -2.75, 5.5)),
                archive.field(FIRST_DAY.plusDays(1)).orElseThrow().vectors());
        assertTrue(archive.field(FIRST_DAY.minusDays(1)).isEmpty());
        assertThrows(UnsupportedOperationException.class, () -> first.vectors().clear());
    }

    @Test
    void rejectsDuplicateCoordinatesAndNonFiniteVectors() {
        assertThrows(IOException.class, () -> WindArchive.read(new StringReader(HEADER + """
                2018-09-12,-5.0,35.0,3.250,-4.000
                2018-09-12,-5.0,35.0,-2.750,5.500
                """)));
        assertThrows(IOException.class, () -> WindArchive.read(new StringReader(HEADER + """
                2018-09-12,-5.0,35.0,NaN,-4.000
                """)));
    }

    @Test
    void loadsBothSeasonFilesAndDetectsDuplicatesAcrossThem() throws IOException {
        String spring = HEADER + "2016-02-06,30.0,-30.0,3.250,-4.000\n";
        String autumn = HEADER + "2018-09-12,-5.0,35.0,-2.750,5.500\n";
        var archive = WindArchive.read(new StringReader(spring), new StringReader(autumn));

        assertEquals(List.of(new WindArchive.Vector(30, -30, 3.25, -4)),
                archive.field(LocalDate.of(2016, 2, 6)).orElseThrow().vectors());
        assertEquals(List.of(new WindArchive.Vector(-5, 35, -2.75, 5.5)),
                archive.field(FIRST_DAY).orElseThrow().vectors());
        assertThrows(IOException.class, () -> WindArchive.read(new StringReader(spring), new StringReader(spring)));
    }

    @Test
    void matchesTheFirstFixToItsUtcDayAndNearestGridPoint() throws IOException {
        var archive = WindArchive.read(new StringReader(HEADER + """
                2018-09-12,-5.0,35.0,3.000,4.000
                2018-09-12,-7.5,35.0,6.000,8.000
                2018-09-13,-5.0,35.0,0.100,0.000
                """));
        long lastMillisecond = Instant.parse("2018-09-12T23:59:59.999Z").toEpochMilli();

        var sample = archive.sampleAt(lastMillisecond, -5.9, 35.3).orElseThrow();
        assertEquals(FIRST_DAY, sample.day());
        assertEquals(new WindArchive.Vector(-5, 35, 3, 4), sample.vector());
        assertEquals(5, sample.speedMs());
        assertEquals(36.8699, sample.towardDegrees(), 0.0001);

        var calm = archive.sampleAt(lastMillisecond + 1, -5.9, 35.3).orElseThrow();
        assertEquals(FIRST_DAY.plusDays(1), calm.day());
        assertEquals(0.1, calm.speedMs());
        assertNull(calm.towardDegrees());
        assertTrue(archive.sampleAt(lastMillisecond, -9.0, 35.3).isEmpty());
        assertTrue(archive.sampleAt(lastMillisecond - 86_400_000, -5.9, 35.3).isEmpty());
    }

    @Test
    void includesBothUtcEndpointsAndKeepsMissingDaysAtTheSameGridPoint() throws IOException {
        var archive = WindArchive.read(new StringReader(HEADER + """
                2016-02-28,30.0,-30.0,3.000,4.000
                2016-02-29,32.5,-30.0,6.000,8.000
                2016-03-01,30.0,-30.0,-5.000,0.000
                """));
        long from = Instant.parse("2016-02-28T23:45:00Z").toEpochMilli();
        long to = Instant.parse("2016-03-01T00:00:00Z").toEpochMilli();

        var series = archive.series(from, to, 29.6, -30.4);

        assertEquals(30, series.longitude());
        assertEquals(-30, series.latitude());
        assertEquals(850, series.pressureHpa());
        assertEquals(2.5, series.gridDegrees());
        assertEquals(List.of(LocalDate.of(2016, 2, 28), LocalDate.of(2016, 2, 29), LocalDate.of(2016, 3, 1)),
                series.readings().stream().map(WindArchive.DailyReading::day).toList());
        assertEquals(5, series.readings().getFirst().speedMs());
        assertNull(series.readings().get(1).speedMs());
        assertNull(series.readings().get(1).towardDegrees());
        assertEquals(5, series.readings().getLast().speedMs());
        assertEquals(270, series.readings().getLast().towardDegrees());
    }

    @Test
    void samplesOnlyTheFirstFixPerUtcDayAndBreaksAcrossMissingSamples() throws IOException {
        var archive = WindArchive.read(new StringReader(HEADER + """
                2018-09-12,-5.0,35.0,3.000,4.000
                2018-09-12,-7.5,35.0,6.000,8.000
                2018-09-13,-5.0,35.0,1.000,0.000
                2018-09-15,-5.0,35.0,6.000,8.000
                2018-09-16,-5.0,35.0,0.000,4.000
                """));
        long start = Instant.parse("2018-09-12T03:00:00Z").toEpochMilli();
        long day = 86_400_000L;
        var profile = archive.route(List.of(
                new MigrationArchive.Observation(start, -5, 35),
                new MigrationArchive.Observation(start + 3_600_000, -7.5, 35),
                new MigrationArchive.Observation(start + day, -20, 35),
                new MigrationArchive.Observation(start + day + 3_600_000, -5, 35),
                new MigrationArchive.Observation(start + 3 * day, -5, 35),
                new MigrationArchive.Observation(start + 4 * day, -5, 35)));

        assertEquals(List.of(
                new WindArchive.RoutePoint(start, 5, false),
                new WindArchive.RoutePoint(start + 3 * day, 10, true),
                new WindArchive.RoutePoint(start + 4 * day, 4, false)), profile.points());
        assertEquals(850, profile.pressureHpa());
        assertEquals(2.5, profile.gridDegrees());
    }
}
