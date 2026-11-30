package io.github.cristiancalauz.airspace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.StringReader;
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
}
