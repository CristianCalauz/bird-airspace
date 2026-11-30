package io.github.cristiancalauz.airspace;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

final class MigrationLibrary {
    static final String DEFAULT_COHORT = "first";

    private final Map<String, Dataset> datasets;
    private final List<Cohort> cohorts;
    private final TrackCoverage.Grid coverage;

    MigrationLibrary(List<Dataset> datasets) {
        this.datasets = datasets.stream().collect(Collectors.toUnmodifiableMap(Dataset::id, Function.identity()));
        cohorts = datasets.stream().map(dataset -> new Cohort(dataset.id(), dataset.label(),
                dataset.archive().catalogue().birds())).toList();
        coverage = TrackCoverage.from(datasets.stream().map(Dataset::archive).toList());
    }

    List<Cohort> cohorts() {
        return cohorts;
    }

    TrackCoverage.Grid coverage() {
        return coverage;
    }

    Optional<MigrationArchive> archive(String id) {
        return Optional.ofNullable(datasets.get(id)).map(Dataset::archive);
    }

    record Dataset(String id, String label, MigrationArchive archive) {}

    public record Cohort(String id, String label, List<MigrationArchive.Bird> birds) {}
}
