package io.github.cristiancalauz.airspace;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

final class MigrationLibrary {
    static final String DEFAULT_COHORT = "first";
    static final String DEFAULT_SEASON = "autumn-2018";

    private final Map<String, Dataset> datasets;
    private final List<Cohort> cohorts;
    private final Map<String, TrackCoverage.Grid> coverage;

    MigrationLibrary(List<Dataset> datasets) {
        this.datasets = datasets.stream().collect(Collectors.toUnmodifiableMap(Dataset::id, Function.identity()));
        cohorts = datasets.stream().map(dataset -> new Cohort(dataset.id(), dataset.label(), dataset.season(),
                dataset.archive().catalogue().birds())).toList();
        var bySeason = datasets.stream().collect(Collectors.groupingBy(dataset -> dataset.season().id(),
                Collectors.mapping(Dataset::archive, Collectors.toList())));
        coverage = bySeason.entrySet().stream().collect(Collectors.toUnmodifiableMap(
                Map.Entry::getKey, entry -> TrackCoverage.from(entry.getValue())));
    }

    List<Cohort> cohorts() {
        return cohorts;
    }

    Optional<TrackCoverage.Grid> coverage(String season) {
        return Optional.ofNullable(coverage.get(season));
    }

    Optional<MigrationArchive> archive(String id) {
        return Optional.ofNullable(datasets.get(id)).map(Dataset::archive);
    }

    record Dataset(String id, String label, Season season, MigrationArchive archive) {}

    public record Species(String id, String name, String plural, String scientificName) {}

    public record Season(String id, String label, String heading, String description, boolean hasWind,
            Species species, String region, @JsonInclude(JsonInclude.Include.NON_NULL) String altitudeReference) {}

    public record Cohort(String id, String label, Season season, List<MigrationArchive.Bird> birds) {}
}
