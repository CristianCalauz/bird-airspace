package io.github.cristiancalauz.airspace;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.TreeMap;
import java.util.regex.Pattern;

final class TrackImporter {
    private static final String HEADER = "bird_id,name,timestamp,longitude,latitude";
    private static final Pattern BIRD_ID = Pattern.compile("[a-z0-9]+(?:-[a-z0-9]+)*");

    private TrackImporter() {}

    static ImportResult read(Reader source) throws IOException {
        var reader = new BufferedReader(source);
        if (!HEADER.equals(reader.readLine())) {
            throw new IOException("Expected CSV header " + HEADER);
        }

        var tracks = new TreeMap<String, MigrationArchive.Track>();
        int invalidRows = 0;
        int duplicateRows = 0;
        String line;
        while ((line = reader.readLine()) != null) {
            var columns = line.split(",", -1);
            var observation = parseObservation(columns);
            if (observation == null) {
                invalidRows++;
                continue;
            }

            var track = tracks.computeIfAbsent(columns[0], id -> new MigrationArchive.Track(columns[1], new TreeMap<>()));
            if (!track.name().equals(columns[1])) {
                invalidRows++;
            } else if (track.observations().putIfAbsent(observation.time(), observation) != null) {
                duplicateRows++;
            }
        }

        if (tracks.isEmpty()) {
            throw new IOException("The track archive contains no valid GPS observations");
        }
        return new ImportResult(new MigrationArchive(tracks), invalidRows, duplicateRows);
    }

    private static MigrationArchive.Observation parseObservation(String[] columns) {
        if (columns.length != 5 || !BIRD_ID.matcher(columns[0]).matches() || columns[1].isBlank()) {
            return null;
        }
        try {
            long time = Instant.parse(columns[2]).toEpochMilli();
            double longitude = Double.parseDouble(columns[3]);
            double latitude = Double.parseDouble(columns[4]);
            if (!Double.isFinite(longitude) || Math.abs(longitude) > 180
                    || !Double.isFinite(latitude) || Math.abs(latitude) > 90) {
                return null;
            }
            return new MigrationArchive.Observation(time, longitude, latitude);
        } catch (DateTimeParseException | NumberFormatException | ArithmeticException exception) {
            return null;
        }
    }

    record ImportResult(MigrationArchive archive, int invalidRows, int duplicateRows) {}
}
