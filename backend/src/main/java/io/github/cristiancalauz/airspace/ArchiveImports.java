package io.github.cristiancalauz.airspace;

import java.util.List;

record ArchiveImports(List<MigrationLibrary.Dataset> datasets, Report report) {
    public record Report(double elapsedMs, List<Task> tasks) {}

    public record Task(String cohort, String label, double startedMs, double finishedMs, boolean virtual,
            int observations, int birds, int invalidRows, int duplicateRows) {}
}
