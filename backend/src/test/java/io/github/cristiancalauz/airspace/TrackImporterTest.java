package io.github.cristiancalauz.airspace;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.StringReader;
import java.time.Instant;

import org.junit.jupiter.api.Test;

class TrackImporterTest {
    private static final String HEADER = "bird_id,name,timestamp,longitude,latitude\n";

    @Test
    void validatesAndIndexesUnorderedObservations() throws IOException {
        var imported = TrackImporter.read(new StringReader(HEADER + """
                linus-b,Linus B,2018-09-02T12:00:00Z,-7,31
                linus-b,Linus B,2018-09-01T12:00:00Z,-6,35
                linus-b,Linus B,2018-09-01T12:00:00Z,-99,35
                linus-b,Linus B,2018-09-03T12:00:00Z,NaN,35
                linus-b,Linus B,2018-09-03T12:00:00Z,-6,91
                linus-b,Linus B,invalid,-6,35
                linus-b,Other name,2018-09-04T12:00:00Z,-6,35
                missing-fields
                """));

        var archive = imported.archive();
        long first = Instant.parse("2018-09-01T12:00:00Z").toEpochMilli();
        long second = Instant.parse("2018-09-02T12:00:00Z").toEpochMilli();
        assertThat(imported.invalidRows()).isEqualTo(5);
        assertThat(imported.duplicateRows()).isEqualTo(1);
        assertThat(archive.catalogue().bounds()).isEqualTo(new MigrationArchive.Bounds(-7, 31, -6, 35));
        assertThat(archive.observations("linus-b", first, second).orElseThrow())
                .extracting(MigrationArchive.Observation::time).containsExactly(first, second);
        assertThat(archive.observations("linus-b", first, first).orElseThrow())
                .containsExactly(new MigrationArchive.Observation(first, -6, 35));
        assertThat(archive.observations("linus-b", first + 1, second - 1).orElseThrow()).isEmpty();
        assertThat(archive.observations("unknown", first, second)).isEmpty();
    }

    @Test
    void rejectsEmptyOrUnrecognisedArchives() {
        assertThatThrownBy(() -> TrackImporter.read(new StringReader(HEADER)))
                .isInstanceOf(IOException.class).hasMessageContaining("no valid GPS observations");
        assertThatThrownBy(() -> TrackImporter.read(new StringReader("unknown,header\n")))
                .isInstanceOf(IOException.class).hasMessageContaining("Expected CSV header");
    }
}
