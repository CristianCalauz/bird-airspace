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
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.stream.Collectors;

final class MigrationLibrary implements AutoCloseable {
    static final String DEFAULT_COHORT = "first";
    static final String DEFAULT_SEASON = "autumn-2018";

    private final Map<String, Dataset> datasets;
    private final List<Cohort> cohorts;
    private final Map<String, TrackCoverage.Grid> coverage;
    private final ConcurrentHashMap<String, CompletableFuture<IndexedSeason>> pairIndexes = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<CrossingRequest, CompletableFuture<List<CrossingTrack>>> crossingIndexes = new ConcurrentHashMap<>();
    private final ExecutorService rankingWorkers;

    MigrationLibrary(List<Dataset> datasets) {
        this(datasets, Executors.newFixedThreadPool(Math.min(2, Runtime.getRuntime().availableProcessors()),
                Thread.ofPlatform().name("season-ranking-", 0).factory()));
    }

    MigrationLibrary(List<Dataset> datasets, ExecutorService rankingWorkers) {
        this.rankingWorkers = rankingWorkers;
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

    Optional<CompletionStage<List<CrossingTrack>>> seasonCrossings(String season, boolean northbound, List<Double> latitudes,
            boolean includeLegs) {
        if (!coverage.containsKey(season)) return Optional.empty();
        var key = new CrossingRequest(season, northbound, latitudes, includeLegs);
        if (!latitudes.isEmpty()) return Optional.of(crossingsForSeason(key));
        var result = crossingIndexes.computeIfAbsent(key, this::crossingsForSeason);
        return Optional.of(result.whenComplete((crossings, error) -> {
            if (error != null) crossingIndexes.remove(key, result);
        }));
    }

    private CompletableFuture<List<CrossingTrack>> crossingsForSeason(CrossingRequest request) {
        return analyzeCohorts(request.season(), (cohort, archive) -> cohort.birds().stream()
                .map(bird -> new CrossingTrack(cohort.id() + "/" + bird.id(), bird.name(),
                        archive.latitudeCrossings(bird.id(), request.northbound(), request.latitudes(), request.includeLegs())
                                .orElseThrow().stream().map(SeasonCrossing::from).toList()))
                .toList());
    }

    Optional<CompletionStage<List<SeasonLegRoute>>> seasonLegRoutes(String season, boolean northbound, List<Double> latitudes) {
        if (!coverage.containsKey(season)) return Optional.empty();
        return Optional.of(analyzeCohorts(season, (cohort, archive) -> cohort.birds().stream()
                .flatMap(bird -> archive.crossingRoute(bird.id(), northbound, latitudes).stream()
                        .map(route -> new SeasonLegRoute(cohort.id() + "/" + bird.id(), bird.name(), route)))
                .toList()));
    }

    private <T> CompletableFuture<List<T>> analyzeCohorts(String season, BiFunction<Cohort, MigrationArchive, List<T>> analyze) {
        var tasks = cohorts.stream().filter(cohort -> cohort.season().id().equals(season))
                .map(cohort -> CompletableFuture.supplyAsync(
                        () -> analyze.apply(cohort, datasets.get(cohort.id()).archive()), rankingWorkers)).toList();
        return CompletableFuture.allOf(tasks.toArray(CompletableFuture<?>[]::new))
                .thenApply(ignored -> tasks.stream().flatMap(task -> task.join().stream()).toList());
    }

    Optional<CompletionStage<PairAnalysis<SeasonPairs.Ranking>>> closestPairs(
            String season, String bird, LocalDate from, LocalDate through) {
        return analyzePairs(season, bird, index -> index.rank(bird, from, through));
    }

    Optional<CompletionStage<PairAnalysis<SeasonPairs.DailyCounts>>> pairDays(
            String season, String bird, LocalDate from, LocalDate through) {
        return analyzePairs(season, bird, index -> index.dailyCounts(bird, from, through));
    }

    Optional<CompletionStage<PairAnalysis<SeasonPairs.Recurrence>>> pairRecurrence(
            String season, String bird, LocalDate from, LocalDate through, double withinKm) {
        return analyzePairs(season, bird, index -> index.recurrence(bird, from, through, withinKm));
    }

    Optional<CompletionStage<PairAnalysis<SeasonPairs.PairHistory>>> pairHistory(
            String season, String left, String right, LocalDate from, LocalDate through, double withinKm) {
        if (!hasTrack(season, right)) return Optional.empty();
        return analyzePairs(season, left, index -> index.history(left, right, from, through, withinKm));
    }

    private boolean hasTrack(String season, String key) {
        return cohorts.stream().filter(cohort -> cohort.season().id().equals(season))
                .anyMatch(cohort -> cohort.birds().stream().anyMatch(track -> key.equals(cohort.id() + "/" + track.id())));
    }

    private <T> Optional<CompletionStage<PairAnalysis<T>>> analyzePairs(
            String season, String bird, Function<SeasonPairs.Index, T> analyze) {
        if (!coverage.containsKey(season)) return Optional.empty();
        if (bird != null && !hasTrack(season, bird)) return Optional.empty();
        var scheduledHere = new AtomicBoolean();
        var result = pairIndexes.computeIfAbsent(season, key -> {
            scheduledHere.set(true);
            return CompletableFuture.supplyAsync(() -> indexSeason(key), rankingWorkers);
        });
        IndexAccess access = scheduledHere.get() ? IndexAccess.BUILT : result.isDone() ? IndexAccess.CACHED : IndexAccess.SHARED;
        return Optional.of(result.whenComplete((index, error) -> {
            if (error != null) pairIndexes.remove(season, result);
        }).thenApply(index -> {
            long startedAt = System.nanoTime();
            var analysis = analyze.apply(index.data());
            return new PairAnalysis<>(analysis, access, index.buildMs(), elapsedMs(startedAt));
        }));
    }

    private IndexedSeason indexSeason(String season) {
        long startedAt = System.nanoTime();
        var tracks = seasonTracks(season).stream().sorted(Comparator.comparing(SeasonPairs.Track::key)).toList();
        var index = SeasonPairs.index(tracks);
        return new IndexedSeason(index, elapsedMs(startedAt));
    }

    List<SeasonPairs.Track> seasonTracks(String season) {
        return cohorts.stream().filter(cohort -> cohort.season().id().equals(season))
                .flatMap(cohort -> cohort.birds().stream().map(bird -> new SeasonPairs.Track(
                        cohort.id() + "/" + bird.id(), datasets.get(cohort.id()).archive(), bird)))
                .toList();
    }

    private static double elapsedMs(long startedAt) {
        return (System.nanoTime() - startedAt) / 1_000_000.0;
    }

    @Override
    public void close() {
        rankingWorkers.close();
    }

    private record IndexedSeason(SeasonPairs.Index data, double buildMs) {}
    private record CrossingRequest(String season, boolean northbound, List<Double> latitudes, boolean includeLegs) {}
    enum IndexAccess { BUILT, SHARED, CACHED }
    record PairAnalysis<T>(T data, IndexAccess access, double buildMs, double analysisMs) {}
    record Dataset(String id, String label, Season season, MigrationArchive archive) {}

    public record Species(String id, String name, String plural, String scientificName) {}

    public record Season(String id, String label, String heading, String description, boolean hasWind,
            Species species, String region, @JsonInclude(JsonInclude.Include.NON_NULL) String altitudeReference) {}

    public record Cohort(String id, String label, Season season, List<MigrationArchive.Bird> birds) {}
    public record CrossingTrack(String track, String name, List<SeasonCrossing> crossings) {}

    public record SeasonCrossing(double latitude, JourneyAnalysis.Crossing crossing,
            @JsonInclude(JsonInclude.Include.NON_NULL) SeasonLeg legFromPrevious) {
        static SeasonCrossing from(JourneyAnalysis.LatitudeCrossing mark) {
            var leg = mark.legFromPrevious();
            return new SeasonCrossing(mark.latitude(), mark.crossing(),
                    leg == null ? null : new SeasonLeg(leg.km(), leg.observedMillis(), leg.gaps().size()));
        }
    }

    public record SeasonLeg(double km, long observedMillis, int gapCount) {}
    public record SeasonLegRoute(String track, String name, JourneyAnalysis.CrossingRoute route) {}
}
