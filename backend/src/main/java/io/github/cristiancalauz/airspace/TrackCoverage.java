package io.github.cristiancalauz.airspace;

import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

final class TrackCoverage {
    private static final double CELL_DEGREES = 0.5;

    private TrackCoverage() {}

    static Grid from(List<MigrationArchive> archives) {
        var birdsByCell = new HashMap<CellIndex, Set<String>>();
        var birdIds = new HashSet<String>();
        for (var archive : archives) {
            for (var bird : archive.catalogue().birds()) {
                birdIds.add(bird.id());
                for (var fix : archive.observations(bird.id(), bird.start(), bird.end()).orElseThrow()) {
                    var cell = new CellIndex(index(fix.longitude(), 180), index(fix.latitude(), 90));
                    birdsByCell.computeIfAbsent(cell, ignored -> new HashSet<>()).add(bird.id());
                }
            }
        }
        var cells = birdsByCell.entrySet().stream()
                .map(entry -> new Cell(entry.getKey().column() * CELL_DEGREES,
                        entry.getKey().row() * CELL_DEGREES, entry.getValue().size()))
                .sorted(Comparator.comparingDouble(Cell::west).thenComparingDouble(Cell::south))
                .toList();
        return new Grid(CELL_DEGREES, birdIds.size(), cells);
    }

    private static int index(double coordinate, int maximum) {
        return Math.min((int) Math.floor(coordinate / CELL_DEGREES), (int) (maximum / CELL_DEGREES) - 1);
    }

    private record CellIndex(int column, int row) {}

    public record Grid(double cellDegrees, int birdCount, List<Cell> cells) {}

    public record Cell(double west, double south, int birds) {}
}
