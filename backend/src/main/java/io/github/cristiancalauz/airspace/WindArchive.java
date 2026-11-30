package io.github.cristiancalauz.airspace;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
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
    private static final double CALM_THRESHOLD_MS = 0.25;

    private final Map<LocalDate, DayGrid> days;

    private WindArchive(Map<LocalDate, DayGrid> days) {
        this.days = Map.copyOf(days);
    }

    static WindArchive read(Reader... sources) throws IOException {
        var byDay = new HashMap<LocalDate, Map<GridPoint, Vector>>();
        for (var source : sources) {
            readFields(source, byDay);
        }
        if (byDay.isEmpty()) {
            throw new IOException("The wind archive contains no daily fields");
        }

        var days = new HashMap<LocalDate, DayGrid>();
        byDay.forEach((day, vectors) -> days.put(day, new DayGrid(
                new Field(day, PRESSURE_HPA, GRID_DEGREES, List.copyOf(vectors.values())), Map.copyOf(vectors))));
        return new WindArchive(days);
    }

    private static void readFields(Reader source, Map<LocalDate, Map<GridPoint, Vector>> byDay) throws IOException {
        var reader = new BufferedReader(source);
        if (!HEADER.equals(reader.readLine())) {
            throw new IOException("Expected wind CSV header " + HEADER);
        }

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
    }

    Optional<Field> field(LocalDate day) {
        return Optional.ofNullable(days.get(day)).map(DayGrid::field);
    }

    Optional<Sample> sampleAt(long timestamp, double longitude, double latitude) {
        var day = LocalDate.ofInstant(Instant.ofEpochMilli(timestamp), ZoneOffset.UTC);
        var grid = days.get(day);
        if (grid == null) {
            return Optional.empty();
        }
        var point = new GridPoint(Math.round(longitude / GRID_DEGREES) * GRID_DEGREES,
                Math.round(latitude / GRID_DEGREES) * GRID_DEGREES);
        var vector = grid.vectors().get(point);
        if (vector == null) {
            return Optional.empty();
        }
        double speed = Math.hypot(vector.eastward(), vector.northward());
        Double toward = speed < CALM_THRESHOLD_MS ? null
                : (Math.toDegrees(Math.atan2(vector.eastward(), vector.northward())) + 360) % 360;
        return Optional.of(new Sample(day, PRESSURE_HPA, GRID_DEGREES, vector, speed, toward));
    }

    private record DayGrid(Field field, Map<GridPoint, Vector> vectors) {}

    private record GridPoint(double longitude, double latitude) {}

    public record Field(LocalDate day, int pressureHpa, double gridDegrees, List<Vector> vectors) {}

    public record Vector(double longitude, double latitude, double eastward, double northward) {}

    public record Sample(LocalDate day, int pressureHpa, double gridDegrees, Vector vector,
            double speedMs, Double towardDegrees) {}
}
