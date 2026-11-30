package io.github.cristiancalauz.airspace;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.io.StringReader;
import java.util.List;

import org.junit.jupiter.api.Test;

class TrackCoverageTest {
    @Test
    void countsDistinctBirdsUsingOnlyCellsWithRecordedFixes() throws Exception {
        var first = TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                charlie,Charlie,2018-08-01T00:00:00Z,-0.1,42.1
                charlie,Charlie,2018-08-01T00:30:00Z,-0.4,42.2
                charlie,Charlie,2018-08-01T01:00:00Z,1.0,42.3
                hansi,Hansi,2018-08-01T00:00:00Z,-0.5,42.0
                """)).archive();
        var second = TrackImporter.read(new StringReader("""
                bird_id,name,timestamp,longitude,latitude
                charlie,Charlie,2018-08-02T03:00:00Z,-0.1,42.1
                mirabell,Mirabell,2018-08-02T03:00:00Z,180,90
                """)).archive();

        var grid = TrackCoverage.from(List.of(first, second));

        assertEquals(0.5, grid.cellDegrees());
        assertEquals(3, grid.birdCount());
        assertEquals(List.of(
                new TrackCoverage.Cell(-0.5, 42, 2),
                new TrackCoverage.Cell(1, 42, 1),
                new TrackCoverage.Cell(179.5, 89.5, 1)), grid.cells());
    }
}
