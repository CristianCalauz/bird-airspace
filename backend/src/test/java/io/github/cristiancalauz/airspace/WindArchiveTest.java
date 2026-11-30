package io.github.cristiancalauz.airspace;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
}
