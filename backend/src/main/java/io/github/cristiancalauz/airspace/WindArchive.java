package io.github.cristiancalauz.airspace;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

final class WindArchive {
    private static final String HEADER = "day,longitude,latitude,eastward_ms,northward_ms";
    private static final int PRESSURE_HPA = 850;
    private static final double GRID_DEGREES = 2.5;

    private final Map<LocalDate, Field> fields;

    private WindArchive(Map<LocalDate, Field> fields) {
        this.fields = Map.copyOf(fields);
    }

    static WindArchive read(Reader source) throws IOException {
        var reader = new BufferedReader(source);
        if (!HEADER.equals(reader.readLine())) {
            throw new IOException("Expected wind CSV header " + HEADER);
        }

        var byDay = new HashMap<LocalDate, Map<GridPoint, Vector>>();
        int rowNumber = 1;
        String line;
        while ((line = reader.readLine()) != null) {
            rowNumber++;
            var columns = line.split(",", -1);
            if (columns.length != 5) {
                throw new IOException("Invalid wind row " + rowNumber);
            }
            try {
                var day = LocalDate.parse(columns[0]);
                double longitude = Double.parseDouble(columns[1]);
                double latitude = Double.parseDouble(columns[2]);
                double eastward = Double.parseDouble(columns[3]);
                double northward = Double.parseDouble(columns[4]);
                if (!Double.isFinite(longitude) || Math.abs(longitude) > 180
                        || !Double.isFinite(latitude) || Math.abs(latitude) > 90
                        || !Double.isFinite(eastward) || !Double.isFinite(northward)) {
                    throw new IOException("Invalid wind vector at row " + rowNumber);
                }
                var previous = byDay.computeIfAbsent(day, ignored -> new LinkedHashMap<>())
                        .putIfAbsent(new GridPoint(longitude, latitude), new Vector(longitude, latitude, eastward, northward));
                if (previous != null) {
                    throw new IOException("Duplicate wind vector at row " + rowNumber);
                }
            } catch (DateTimeParseException | NumberFormatException exception) {
                throw new IOException("Invalid wind row " + rowNumber, exception);
            }
        }
        if (byDay.isEmpty()) {
            throw new IOException("The wind archive contains no daily fields");
        }

        var fields = new HashMap<LocalDate, Field>();
        byDay.forEach((day, vectors) -> fields.put(day,
                new Field(day, PRESSURE_HPA, GRID_DEGREES, List.copyOf(vectors.values()))));
        return new WindArchive(fields);
    }

    Optional<Field> field(LocalDate day) {
        return Optional.ofNullable(fields.get(day));
    }

    private record GridPoint(double longitude, double latitude) {}

    public record Field(LocalDate day, int pressureHpa, double gridDegrees, List<Vector> vectors) {}

    public record Vector(double longitude, double latitude, double eastward, double northward) {}
}
