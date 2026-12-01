package io.github.cristiancalauz.airspace;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.CompletionStage;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class MigrationController {
    private final MigrationLibrary library;
    private final WindArchive wind;
    private final ArchiveImports imports;

    MigrationController(MigrationLibrary library, WindArchive wind, ArchiveImports imports) {
        this.library = library;
        this.wind = wind;
        this.imports = imports;
    }

    @GetMapping("/cohorts")
    List<MigrationLibrary.Cohort> cohorts() {
        return library.cohorts();
    }

    @GetMapping("/archive-imports")
    ResponseEntity<ArchiveImports.Report> archiveImports() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(imports.report());
    }

    @GetMapping("/track-coverage")
    TrackCoverage.Grid trackCoverage(@RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season) {
        return library.coverage(season)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown season"));
    }

    @GetMapping("/season-pairs")
    CompletionStage<ResponseEntity<SeasonPairs.Ranking>> closestPairs(@RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season,
            @RequestParam(required = false) String bird,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate through) {
        validateDateRange(from, through);
        return pairResponse(library.closestPairs(season, bird, from, through), bird, "season-rank");
    }

    @GetMapping("/season-pair-days")
    CompletionStage<ResponseEntity<SeasonPairs.DailyCounts>> pairDays(@RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season,
            @RequestParam(required = false) String bird,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate through) {
        validateDateRange(from, through);
        return pairResponse(library.pairDays(season, bird, from, through), bird, "season-count");
    }

    @GetMapping("/season-pair-recurrence")
    CompletionStage<ResponseEntity<SeasonPairs.Recurrence>> pairRecurrence(
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season,
            @RequestParam(required = false) String bird,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate through,
            @RequestParam(defaultValue = "10") double withinKm) {
        validateDateRange(from, through);
        validateThreshold(withinKm);
        return pairResponse(library.pairRecurrence(season, bird, from, through, withinKm), bird, "season-repeat");
    }

    @GetMapping("/season-pair-history")
    CompletionStage<ResponseEntity<?>> pairHistory(
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season,
            @RequestParam String left, @RequestParam String right,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate through,
            @RequestParam(defaultValue = "10") double withinKm,
            @RequestParam(defaultValue = "json") String format) {
        validateDateRange(from, through);
        validateThreshold(withinKm);
        if (left.equals(right)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose two distinct tracks");
        if (!format.equals("json") && !format.equals("csv")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "format must be json or csv");
        }
        return pairResponse(library.pairHistory(season, left, right, from, through, withinKm), left, "season-history")
                .thenApply(response -> format.equals("csv") ? historyDownload(response, season, left, right) : response);
    }

    private static ResponseEntity<String> historyDownload(ResponseEntity<SeasonPairs.PairHistory> response,
            String season, String left, String right) {
        var history = response.getBody();
        var csv = new StringBuilder("date_utc,threshold_km,status,sample_time_utc,distance_km,includes_estimate\r\n");
        for (var day : history.days()) {
            csv.append(day.date()).append(',').append(history.withinKm()).append(',');
            var sample = day.sample();
            if (sample == null) {
                csv.append("gap,,,");
            } else {
                csv.append(day.close() ? "close" : "farther").append(',')
                        .append(Instant.ofEpochMilli(sample.time())).append(',')
                        .append(sample.km()).append(',').append(sample.estimated());
            }
            csv.append("\r\n");
        }
        var filename = ("bird-airspace-" + season + "-" + left + "-" + right).replaceAll("[^a-zA-Z0-9-]", "-") + ".csv";
        return ResponseEntity.ok().headers(response.getHeaders())
                .contentType(MediaType.valueOf("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
                .body(csv.toString());
    }

    private static void validateThreshold(double withinKm) {
        if (!Double.isFinite(withinKm) || withinKm < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "withinKm must be finite and at least zero");
        }
    }

    private static void validateDateRange(LocalDate from, LocalDate through) {
        if (from != null && through != null && from.isAfter(through)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must be at or before through");
        }
    }

    private static <T> CompletionStage<ResponseEntity<T>> pairResponse(
            Optional<CompletionStage<MigrationLibrary.PairAnalysis<T>>> analysis, String bird, String metric) {
        return analysis.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        bird == null ? "Unknown season" : "Unknown season or bird in that season"))
                .thenApply(result -> ResponseEntity.ok().cacheControl(CacheControl.noStore())
                        .header("Server-Timing", String.format(Locale.ROOT, "season-index;desc=%s;dur=%.3f, %s;dur=%.3f",
                                result.access().name().toLowerCase(Locale.ROOT), result.buildMs(), metric, result.analysisMs()))
                        .body(result.data()));
    }

    @GetMapping("/wind")
    WindArchive.Field wind(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate day) {
        return wind.field(day)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No wind data for this date"));
    }

    @GetMapping("/season")
    MigrationArchive.Catalogue season(@RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).catalogue();
    }

    @GetMapping("/birds/{birdId}/track")
    List<MigrationArchive.Observation> track(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort,
            @RequestParam(required = false) Long from, @RequestParam(required = false) Long to) {
        var archive = archive(cohort);
        long start = from == null ? archive.catalogue().start() : from;
        long end = to == null ? archive.catalogue().end() : to;
        if (start > end) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must be at or before to");
        }
        return archive.observations(birdId, start, end)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/birds/{birdId}/journey")
    Journey journey(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        var profile = journeyProfile(cohort, birdId);
        var stopovers = profile.stopovers().stream()
                .map(stay -> new Stopover(stay.from(), stay.to(), stay.longitude(), stay.latitude(), stay.observations(),
                        wind.sampleAt(stay.from(), stay.longitude(), stay.latitude()).orElse(null)))
                .toList();
        return new Journey(profile.totalKm(), profile.points(), stopovers, profile.stopoverRadiusKm(),
                profile.stopoverMinHours());
    }

    @GetMapping("/birds/{birdId}/stopovers/{from}/wind")
    WindArchive.DailySeries stopoverWind(@PathVariable String birdId, @PathVariable long from,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        var stay = journeyProfile(cohort, birdId).stopovers().stream()
                .filter(candidate -> candidate.from() == from)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown stopover"));
        return wind.series(stay.from(), stay.to(), stay.longitude(), stay.latitude());
    }

    @GetMapping("/birds/{birdId}/wind-profile")
    WindArchive.RouteProfile windProfile(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return wind.route(track(birdId, cohort, null, null));
    }

    @GetMapping("/birds/{birdId}/along-track-wind")
    WindArchive.AlongTrackProfile alongTrackWind(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        var archive = archive(cohort);
        var catalogue = archive.catalogue();
        var fixes = archive.observations(birdId, catalogue.start(), catalogue.end())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
        return wind.alongTrack(fixes, catalogue.maxGapMillis());
    }

    @GetMapping("/birds/{birdId}/altitude-profile")
    JourneyAnalysis.AltitudeProfile altitudeProfile(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).altitude(birdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/birds/{birdId}/daily-movement")
    JourneyAnalysis.MovementProfile dailyMovement(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).dailyMovement(birdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/birds/{birdId}/daily-daylight")
    JourneyAnalysis.DaylightProfile dailyDaylight(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).dailyDaylight(birdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/birds/{birdId}/daily-ground-speed")
    JourneyAnalysis.DailyGroundSpeedProfile dailyGroundSpeed(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return JourneyAnalysis.dailyGroundSpeed(dailyMovement(birdId, cohort));
    }

    @GetMapping("/birds/{birdId}/ground-speed")
    List<JourneyAnalysis.GroundSpeed> groundSpeed(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).groundSpeed(birdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/birds/{birdId}/latitude-crossings")
    List<JourneyAnalysis.LatitudeCrossing> latitudeCrossings(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort,
            @RequestParam(defaultValue = "southbound") String direction,
            @RequestParam(required = false) Double latitude, @RequestParam(required = false) Double toLatitude,
            @RequestParam(defaultValue = "false") boolean includeLegs) {
        boolean northbound = northboundCrossings(direction);
        var requested = checkedLatitudes(latitude, toLatitude, northbound);
        return archive(cohort).latitudeCrossings(birdId, northbound, requested, includeLegs)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/season-crossings")
    CompletionStage<List<MigrationLibrary.CrossingTrack>> seasonCrossings(
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season,
            @RequestParam(defaultValue = "southbound") String direction,
            @RequestParam(required = false) Double latitude, @RequestParam(required = false) Double toLatitude,
            @RequestParam(defaultValue = "false") boolean includeLegs) {
        boolean northbound = northboundCrossings(direction);
        return library.seasonCrossings(season, northbound, checkedLatitudes(latitude, toLatitude, northbound), includeLegs)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown season"));
    }

    @GetMapping("/season-leg-routes")
    CompletionStage<List<MigrationLibrary.SeasonLegRoute>> seasonLegRoutes(
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_SEASON) String season,
            @RequestParam(defaultValue = "southbound") String direction,
            @RequestParam Double latitude, @RequestParam Double toLatitude) {
        boolean northbound = northboundCrossings(direction);
        return library.seasonLegRoutes(season, northbound, checkedLatitudes(latitude, toLatitude, northbound))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown season"));
    }

    private static List<Double> checkedLatitudes(Double latitude, Double toLatitude, boolean northbound) {
        Double start = checkedLatitude(latitude);
        if (toLatitude == null) return start == null ? List.of() : List.of(start);
        double finish = checkedLatitude(toLatitude);
        if (start == null || (northbound ? finish <= start : finish >= start)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The finish latitude must follow the start in the chosen direction");
        }
        return List.of(start, finish);
    }

    private static Double checkedLatitude(Double latitude) {
        if (latitude == null) return null;
        if (!Double.isFinite(latitude) || Math.abs(latitude) > 90 || BigDecimal.valueOf(latitude).stripTrailingZeros().scale() > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Latitude must be between -90 and 90 with up to two decimal places");
        }
        return latitude == 0 ? 0.0 : latitude;
    }

    private static boolean northboundCrossings(String direction) {
        return switch (direction) {
            case "northbound" -> true;
            case "southbound" -> false;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown crossing direction");
        };
    }

    @GetMapping("/journey-separation")
    List<JourneyAnalysis.DailySeparation> separation(@RequestParam String left, @RequestParam String right,
            @RequestParam(defaultValue = "day-start") String sample, @RequestParam(defaultValue = "elapsed") String align) {
        var sampling = switch (sample) {
            case "day-start" -> JourneyAnalysis.SeparationSampling.DAY_START;
            case "first-available" -> JourneyAnalysis.SeparationSampling.FIRST_AVAILABLE;
            case "closest" -> JourneyAnalysis.SeparationSampling.CLOSEST;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown separation sampling mode");
        };
        var alignment = separationAlignment(align);
        var first = comparisonTrack(left);
        var second = comparisonTrack(right);
        return JourneyAnalysis.separation(first.archive(), first.bird(), second.archive(), second.bird(), sampling, alignment);
    }

    @GetMapping("/journey-coverage")
    JourneyAnalysis.DayCoverage dayCoverage(@RequestParam String left, @RequestParam String right,
            @RequestParam long day, @RequestParam(defaultValue = "false") boolean distance,
            @RequestParam(defaultValue = "elapsed") String align) {
        var alignment = separationAlignment(align);
        var first = comparisonTrack(left);
        var second = comparisonTrack(right);
        if (day < 0 || day > JourneyAnalysis.lastSharedDay(first.bird(), second.bird(), alignment)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Day is outside the common replay span");
        }
        return JourneyAnalysis.dayCoverage(first.archive(), first.bird(), second.archive(), second.bird(), day, distance, alignment);
    }

    private static JourneyAnalysis.SeparationAlignment separationAlignment(String align) {
        return switch (align) {
            case "elapsed" -> JourneyAnalysis.SeparationAlignment.ELAPSED;
            case "calendar" -> JourneyAnalysis.SeparationAlignment.CALENDAR;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown separation time alignment");
        };
    }

    private ComparisonTrack comparisonTrack(String key) {
        var segments = key.split("/", -1);
        if (segments.length != 2 || segments[0].isBlank() || segments[1].isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected cohort/bird");
        }
        var archive = archive(segments[0]);
        var bird = archive.bird(segments[1])
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
        return new ComparisonTrack(archive, bird);
    }

    private JourneyAnalysis.Profile journeyProfile(String cohort, String birdId) {
        return archive(cohort).journey(birdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    private MigrationArchive archive(String cohort) {
        return library.archive(cohort)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown cohort"));
    }

    private record ComparisonTrack(MigrationArchive archive, MigrationArchive.Bird bird) {}

    public record Journey(double totalKm, List<JourneyAnalysis.Distance> points, List<Stopover> stopovers,
            double stopoverRadiusKm, int stopoverMinHours) {}

    public record Stopover(long from, long to, double longitude, double latitude, int observations,
            WindArchive.Sample wind) {}
}
