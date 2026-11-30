package io.github.cristiancalauz.airspace;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Function;
import java.util.stream.Collectors;

final class MigrationLibrary implements AutoCloseable {
    static final String DEFAULT_COHORT = "first";
    static final String DEFAULT_SEASON = "autumn-2018";

    private final Map<String, Dataset> datasets;
    private final List<Cohort> cohorts;
    private final Map<String, TrackCoverage.Grid> coverage;
    private final ConcurrentHashMap<String, CompletableFuture<SeasonPairs.Index>> pairIndexes = new ConcurrentHashMap<>();
    private final ExecutorService rankingWorkers = Executors.newFixedThreadPool(Math.min(2, Runtime.getRuntime().availableProcessors()),
            Thread.ofPlatform().name("season-ranking-", 0).factory());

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

    Optional<CompletionStage<SeasonPairs.Ranking>> closestPairs(String season, String bird, LocalDate from, LocalDate through) {
        if (!coverage.containsKey(season)) return Optional.empty();
        if (bird != null && cohorts.stream().filter(cohort -> cohort.season().id().equals(season))
                .noneMatch(cohort -> cohort.birds().stream().anyMatch(track -> bird.equals(cohort.id() + "/" + track.id())))) {
            return Optional.empty();
        }
        var result = pairIndexes.computeIfAbsent(season, key -> CompletableFuture.supplyAsync(() -> indexSeason(key), rankingWorkers));
        return Optional.of(result.whenComplete((index, error) -> {
            if (error != null) pairIndexes.remove(season, result);
        }).thenApply(index -> index.rank(bird, from, through)));
    }

    private SeasonPairs.Index indexSeason(String season) {
        var tracks = cohorts.stream().filter(cohort -> cohort.season().id().equals(season))
                .flatMap(cohort -> cohort.birds().stream().map(bird -> new SeasonPairs.Track(
                        cohort.id() + "/" + bird.id(), datasets.get(cohort.id()).archive(), bird)))
                .sorted(Comparator.comparing(SeasonPairs.Track::key))
                .toList();
        return SeasonPairs.index(tracks);
    }

    @Override
    public void close() {
        rankingWorkers.close();
    }

    record Dataset(String id, String label, Season season, MigrationArchive archive) {}

    public record Species(String id, String name, String plural, String scientificName) {}

    public record Season(String id, String label, String heading, String description, boolean hasWind,
            Species species, String region, @JsonInclude(JsonInclude.Include.NON_NULL) String altitudeReference) {}

    public record Cohort(String id, String label, Season season, List<MigrationArchive.Bird> birds) {}
}
