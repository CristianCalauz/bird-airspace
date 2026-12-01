package io.github.cristiancalauz.airspace;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.github.cristiancalauz.airspace.MigrationArchive.Bird;
import io.github.cristiancalauz.airspace.MigrationArchive.Observation;
import io.github.cristiancalauz.airspace.MigrationArchive.Position;
import io.github.cristiancalauz.airspace.MigrationArchive.PositionWindow;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.NavigableMap;

final class JourneyAnalysis {
    static final double STOPOVER_RADIUS_KM = 10;
    static final int STOPOVER_MIN_HOURS = 24;
    private static final double EARTH_RADIUS_KM = 6371.0088;
    private static final long DAY_MILLIS = Duration.ofDays(1).toMillis();
    private static final long HOUR_MILLIS = Duration.ofHours(1).toMillis();
    private static final List<Double> CROSSING_LATITUDES = List.of(50.0, 38.0, 24.5, 10.0);

    private JourneyAnalysis() {}

    static Profile profile(List<Observation> observations, long gapLimitMillis) {
        var distances = new ArrayList<Distance>(observations.size());
        var stopovers = new ArrayList<Stopover>();
        var previous = observations.getFirst();
        distances.add(new Distance(previous.time(), 0, false));
        int candidateStart = 0;
        double cumulativeKm = 0;

        for (int index = 1; index < observations.size(); index++) {
            var current = observations.get(index);
            boolean gap = current.time() - previous.time() > gapLimitMillis;
            if (!gap) {
                cumulativeKm += distanceKm(previous, current);
            }
            distances.add(new Distance(current.time(), cumulativeKm, gap));

            if (gap || distanceKm(observations.get(candidateStart), current) > STOPOVER_RADIUS_KM) {
                addStopover(observations, stopovers, candidateStart, index - 1);
                candidateStart = index;
            }
            previous = current;
        }
        addStopover(observations, stopovers, candidateStart, observations.size() - 1);
        return new Profile(cumulativeKm, List.copyOf(distances), List.copyOf(stopovers),
                STOPOVER_RADIUS_KM, STOPOVER_MIN_HOURS);
    }

    static AltitudeProfile altitude(Iterable<Observation> observations, long gapLimitMillis) {
        var points = new ArrayList<Altitude>();
        Observation previous = null;
        Altitude peak = null;
        for (var observation : observations) {
            if (observation.altitudeM() == null) {
                previous = null;
                continue;
            }
            boolean gap = !points.isEmpty() && (previous == null || observation.time() - previous.time() > gapLimitMillis);
            var point = new Altitude(observation.time(), observation.altitudeM(), gap);
            points.add(point);
            if (peak == null || point.altitudeM() > peak.altitudeM()) peak = point;
            previous = observation;
        }
        return new AltitudeProfile(List.copyOf(points), peak);
    }

    static MovementProfile dailyMovement(Iterable<Observation> observations, long gapLimitMillis) {
        var points = new ArrayList<DailyMovement>();
        Observation previous = null;
        DailyMovement sample = null;
        long sampleDay = 0;
        for (var current : observations) {
            var first = previous;
            previous = current;
            if (first == null) continue;
            long duration = current.time() - first.time();
            long day = Math.floorDiv(first.time(), DAY_MILLIS);
            if (duration <= 0 || duration > gapLimitMillis || day != Math.floorDiv(current.time(), DAY_MILLIS)) continue;

            double km = distanceKm(first, current);
            if (sample != null && day == sampleDay) {
                sample = new DailyMovement(sample.time(), sample.km() + km, sample.observedMillis() + duration,
                        sample.segments() + 1, sample.gapBefore());
            } else {
                if (sample != null) points.add(sample);
                sample = new DailyMovement(first.time(), km, duration, 1, sample != null && day - sampleDay > 1);
                sampleDay = day;
            }
        }
        if (sample != null) points.add(sample);
        return new MovementProfile(gapLimitMillis, List.copyOf(points));
    }

    static DaylightProfile dailyDaylight(Iterable<Observation> observations) {
        var points = new ArrayList<DailyDaylight>();
        long day = 0;
        long time = 0;
        int fixes = 0;
        int nightFixes = 0;
        Long firstNightAt = null;
        boolean gap = false;
        for (var fix : observations) {
            long fixDay = Math.floorDiv(fix.time(), DAY_MILLIS);
            if (fixes == 0 || fixDay != day) {
                if (fixes > 0) points.add(new DailyDaylight(time, fixes, nightFixes, firstNightAt, gap));
                gap = fixes > 0 && fixDay - day > 1;
                day = fixDay;
                time = fix.time();
                fixes = 0;
                nightFixes = 0;
                firstNightAt = null;
            }
            fixes++;
            if (!Sunlight.isDaylight(fix.time(), fix.longitude(), fix.latitude())) {
                nightFixes++;
                if (firstNightAt == null) firstNightAt = fix.time();
            }
        }
        if (fixes > 0) points.add(new DailyDaylight(time, fixes, nightFixes, firstNightAt, gap));
        return new DaylightProfile(List.copyOf(points));
    }

    static List<LatitudeCrossing> latitudeCrossings(Iterable<Observation> observations, long gapLimitMillis,
            boolean northbound, List<Double> requestedLatitudes) {
        var latitudes = !requestedLatitudes.isEmpty() ? requestedLatitudes
                : northbound ? CROSSING_LATITUDES.reversed() : CROSSING_LATITUDES;
        return latitudes.stream()
                .map(latitude -> new LatitudeCrossing(latitude, firstCrossing(observations, gapLimitMillis, latitude, northbound)))
                .toList();
    }

    static List<LatitudeCrossing> withCrossingLegs(NavigableMap<Long, Observation> observations, long gapLimitMillis,
            List<LatitudeCrossing> crossings) {
        var measured = new ArrayList<>(crossings);
        for (int index = 1; index < crossings.size(); index++) {
            var start = crossings.get(index - 1);
            var finish = crossings.get(index);
            if (start.crossing() == null || finish.crossing() == null || start.crossing().time() >= finish.crossing().time()) {
                continue;
            }
            var leg = crossingLeg(observations, gapLimitMillis, start, finish);
            measured.set(index, new LatitudeCrossing(finish.latitude(), finish.crossing(), leg));
        }
        return List.copyOf(measured);
    }

    private static CrossingLeg crossingLeg(NavigableMap<Long, Observation> observations, long gapLimitMillis,
            LatitudeCrossing start, LatitudeCrossing finish) {
        long from = start.crossing().time();
        long to = finish.crossing().time();
        var previous = observations.floorEntry(from).getValue();
        long lastFix = observations.ceilingKey(to);
        var gaps = new ArrayList<CrossingGap>();
        var distancePoints = new ArrayList<Distance>();
        distancePoints.add(new Distance(from, 0, false));
        long observedMillis = 0;
        double km = 0;
        for (var current : observations.subMap(previous.time(), false, lastFix, true).values()) {
            var first = previous;
            previous = current;
            long intervalStart = Math.max(from, first.time());
            long intervalEnd = Math.min(to, current.time());
            if (current.time() - first.time() > gapLimitMillis) {
                gaps.add(new CrossingGap(intervalStart, intervalEnd));
                distancePoints.add(new Distance(intervalEnd, km, true));
                continue;
            }

            boolean atStart = first.time() <= from;
            boolean atFinish = current.time() >= to;
            km += distanceKm(atStart ? start.crossing().longitude() : first.longitude(),
                    atStart ? start.latitude() : first.latitude(),
                    atFinish ? finish.crossing().longitude() : current.longitude(),
                    atFinish ? finish.latitude() : current.latitude());
            observedMillis += intervalEnd - intervalStart;
            distancePoints.add(new Distance(intervalEnd, km, false));
        }
        return new CrossingLeg(km, observedMillis, List.copyOf(gaps), List.copyOf(distancePoints));
    }

    static CrossingRoute crossingRoute(NavigableMap<Long, Observation> observations, LatitudeCrossing start, LatitudeCrossing finish) {
        var from = new Observation(start.crossing().time(), start.crossing().longitude(), start.latitude());
        var to = new Observation(finish.crossing().time(), finish.crossing().longitude(), finish.latitude());
        var segments = new ArrayList<List<Observation>>();
        var segment = new ArrayList<Observation>();
        for (var point : finish.legFromPrevious().distancePoints()) {
            if (point.gapBefore()) {
                segments.add(List.copyOf(segment));
                segment.clear();
            }
            long time = point.time();
            segment.add(time == from.time() ? from : time == to.time() ? to : observations.get(time));
        }
        segments.add(List.copyOf(segment));
        return new CrossingRoute(from, to, List.copyOf(segments));
    }

    private static Crossing firstCrossing(Iterable<Observation> observations, long gapLimitMillis, double latitude,
            boolean northbound) {
        Observation previous = null;
        for (var current : observations) {
            var from = previous;
            previous = current;
            if (from == null) continue;
            long duration = current.time() - from.time();
            if (duration <= 0 || duration > gapLimitMillis) continue;
            boolean reaches = northbound ? from.latitude() < latitude && current.latitude() >= latitude
                    : from.latitude() > latitude && current.latitude() <= latitude;
            if (!reaches) continue;
            if (current.latitude() == latitude) return new Crossing(current.time(), current.longitude(), false);
            double fraction = (latitude - from.latitude()) / (current.latitude() - from.latitude());
            return new Crossing(from.time() + Math.round(duration * fraction),
                    from.longitude() + (current.longitude() - from.longitude()) * fraction, true);
        }
        return null;
    }

    static DailyGroundSpeedProfile dailyGroundSpeed(MovementProfile movement) {
        var points = movement.points().stream().map(point -> new DailyGroundSpeed(point.time(),
                kmPerHour(point.km(), point.observedMillis()), point.observedMillis(), point.segments(), point.gapBefore()))
                .toList();
        return new DailyGroundSpeedProfile(movement.maxGapMillis(), points);
    }

    static List<GroundSpeed> groundSpeed(Iterable<Observation> observations, long gapLimitMillis) {
        var segments = new ArrayList<GroundSpeed>();
        Observation previous = null;
        for (var current : observations) {
            if (previous != null) {
                long duration = current.time() - previous.time();
                if (duration > 0 && duration <= gapLimitMillis) {
                    segments.add(new GroundSpeed(previous.time(), current.time(), kmPerHour(distanceKm(previous, current), duration)));
                }
            }
            previous = current;
        }
        return List.copyOf(segments);
    }

    private static double kmPerHour(double kilometres, long milliseconds) {
        return kilometres * HOUR_MILLIS / milliseconds;
    }

    static List<DailySeparation> separation(MigrationArchive leftArchive, Bird left, MigrationArchive rightArchive,
            Bird right, SeparationSampling sampling, SeparationAlignment alignment) {
        boolean calendar = alignment == SeparationAlignment.CALENDAR;
        long from = calendar ? overlapStart(left, right) : 0;
        long through = calendar ? overlapEnd(left, right) : sharedDuration(left, right);
        if (from > through) return List.of();
        long leftOrigin = calendar ? 0 : left.start();
        long rightOrigin = calendar ? 0 : right.start();
        long firstDay = Math.floorDiv(from, DAY_MILLIS);
        long lastDay = Math.floorDiv(through, DAY_MILLIS);
        var points = new ArrayList<DailySeparation>();
        for (long day = firstDay; day <= lastDay; day++) {
            long midnight = day * DAY_MILLIS;
            long dayStart = Math.max(from, midnight);
            long dayIndex = day - firstDay;
            long offset = switch (sampling) {
                case DAY_START -> dayStart;
                case FIRST_AVAILABLE -> sharedPositionTime(leftArchive, left, rightArchive, right, leftOrigin,
                        rightOrigin, dayStart, Math.min(through, midnight + DAY_MILLIS - 1));
                case CLOSEST -> dayCoverage(leftArchive, left, rightArchive, right, dayIndex, true, alignment)
                        .distance().stream().flatMap(List::stream)
                        .min(Comparator.comparingDouble(IntradayDistance::km).thenComparingLong(IntradayDistance::offset))
                        .map(sample -> midnight + sample.offset()).orElse(dayStart);
            };
            long leftTime = leftOrigin + offset;
            long rightTime = rightOrigin + offset;
            var first = leftArchive.positionAt(left.id(), leftTime);
            var second = rightArchive.positionAt(right.id(), rightTime);
            Double km = current(first) && current(second) ? distanceKm(first, second) : null;
            points.add(new DailySeparation(dayIndex, leftTime, rightTime, first.phase(), second.phase(), km));
        }
        return List.copyOf(points);
    }

    static long lastSharedDay(Bird left, Bird right, SeparationAlignment alignment) {
        if (alignment == SeparationAlignment.ELAPSED) return sharedDuration(left, right) / DAY_MILLIS;
        long start = overlapStart(left, right);
        long end = overlapEnd(left, right);
        return end < start ? -1 : Math.floorDiv(end, DAY_MILLIS) - Math.floorDiv(start, DAY_MILLIS);
    }

    private static long overlapStart(Bird left, Bird right) {
        return Math.max(left.start(), right.start());
    }

    private static long overlapEnd(Bird left, Bird right) {
        return Math.min(left.end(), right.end());
    }

    private static long sharedDuration(Bird left, Bird right) {
        return Math.min(left.end() - left.start(), right.end() - right.start());
    }

    static DayCoverage dayCoverage(MigrationArchive leftArchive, Bird left, MigrationArchive rightArchive,
            Bird right, long day, boolean includeDistance, SeparationAlignment alignment) {
        boolean calendar = alignment == SeparationAlignment.CALENDAR;
        long firstDay = calendar ? Math.floorDiv(overlapStart(left, right), DAY_MILLIS) : 0;
        long dayStart = (firstDay + day) * DAY_MILLIS;
        long leftStart = calendar ? dayStart : left.start() + dayStart;
        long rightStart = calendar ? dayStart : right.start() + dayStart;
        var first = dailyWindows(leftArchive, left, leftStart);
        var second = dailyWindows(rightArchive, right, rightStart);
        var shared = new ArrayList<PositionWindow>();
        int a = 0;
        int b = 0;
        while (a < first.size() && b < second.size()) {
            var leftWindow = first.get(a);
            var rightWindow = second.get(b);
            long from = Math.max(leftWindow.from(), rightWindow.from());
            long through = Math.min(leftWindow.through(), rightWindow.through());
            if (from <= through) shared.add(new PositionWindow(from, through));
            if (leftWindow.through() == through) a++;
            if (rightWindow.through() == through) b++;
        }
        var distance = includeDistance ? shared.stream()
                .map(window -> hourlySeparation(leftArchive, left, leftStart, rightArchive, right, rightStart, window))
                .toList() : null;
        return new DayCoverage(first, second, List.copyOf(shared), distance);
    }

    private static List<IntradayDistance> hourlySeparation(MigrationArchive leftArchive, Bird left, long leftStart,
            MigrationArchive rightArchive, Bird right, long rightStart, PositionWindow window) {
        var samples = new ArrayList<IntradayDistance>();
        samples.add(distanceAt(leftArchive, left, leftStart, rightArchive, right, rightStart, window.from()));
        long firstHour = (window.from() / HOUR_MILLIS + 1) * HOUR_MILLIS;
        for (long hour = firstHour; hour < window.through(); hour += HOUR_MILLIS) {
            samples.add(distanceAt(leftArchive, left, leftStart, rightArchive, right, rightStart, hour));
        }
        if (window.through() > window.from()) {
            samples.add(distanceAt(leftArchive, left, leftStart, rightArchive, right, rightStart, window.through()));
        }
        return List.copyOf(samples);
    }

    private static IntradayDistance distanceAt(MigrationArchive leftArchive, Bird left, long leftStart,
            MigrationArchive rightArchive, Bird right, long rightStart, long offset) {
        var first = leftArchive.positionAt(left.id(), leftStart + offset);
        var second = rightArchive.positionAt(right.id(), rightStart + offset);
        boolean estimated = first.phase().equals("estimated") || second.phase().equals("estimated");
        return new IntradayDistance(offset, distanceKm(first, second), estimated);
    }

    private static List<PositionWindow> dailyWindows(MigrationArchive archive, Bird bird, long start) {
        return archive.positionWindows(bird.id(), start, start + DAY_MILLIS - 1).stream()
                .map(window -> new PositionWindow(window.from() - start, window.through() - start))
                .toList();
    }

    private static long sharedPositionTime(MigrationArchive leftArchive, Bird left, MigrationArchive rightArchive,
            Bird right, long leftOrigin, long rightOrigin, long from, long through) {
        long candidate = from;
        while (candidate <= through) {
            var first = leftArchive.nextPositionTime(left.id(), leftOrigin + candidate);
            var second = rightArchive.nextPositionTime(right.id(), rightOrigin + candidate);
            if (first == null || second == null) break;
            // Neither bird can share a position before the later of its two available offsets.
            long next = Math.max(first - leftOrigin, second - rightOrigin);
            if (next == candidate) return candidate;
            candidate = next;
        }
        return from;
    }

    private static boolean current(Position position) {
        return position.phase().equals("recorded") || position.phase().equals("estimated");
    }

    private static void addStopover(List<Observation> observations, List<Stopover> stopovers, int from, int to) {
        var first = observations.get(from);
        var last = observations.get(to);
        if (last.time() - first.time() >= Duration.ofHours(STOPOVER_MIN_HOURS).toMillis()) {
            stopovers.add(new Stopover(first.time(), last.time(), first.longitude(), first.latitude(), to - from + 1));
        }
    }

    static double distanceKm(Observation first, Observation second) {
        return distanceKm(first.longitude(), first.latitude(), second.longitude(), second.latitude());
    }

    private static double distanceKm(Position first, Position second) {
        return distanceKm(first.coordinates().getFirst(), first.coordinates().getLast(),
                second.coordinates().getFirst(), second.coordinates().getLast());
    }

    private static double distanceKm(double firstLongitude, double firstLatitude, double secondLongitude, double secondLatitude) {
        double latitude1 = Math.toRadians(firstLatitude);
        double latitude2 = Math.toRadians(secondLatitude);
        double halfLatitude = Math.sin((latitude2 - latitude1) / 2);
        double halfLongitude = Math.sin(Math.toRadians(secondLongitude - firstLongitude) / 2);
        double haversine = halfLatitude * halfLatitude
                + Math.cos(latitude1) * Math.cos(latitude2) * halfLongitude * halfLongitude;
        return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, haversine)));
    }

    static double initialBearingRadians(Observation first, Observation second) {
        double latitude1 = Math.toRadians(first.latitude());
        double latitude2 = Math.toRadians(second.latitude());
        double longitudeChange = Math.toRadians(second.longitude() - first.longitude());
        double east = Math.sin(longitudeChange) * Math.cos(latitude2);
        double north = Math.cos(latitude1) * Math.sin(latitude2)
                - Math.sin(latitude1) * Math.cos(latitude2) * Math.cos(longitudeChange);
        return Math.atan2(east, north);
    }

    public record Distance(long time, double km, boolean gapBefore) {}
    public record Altitude(long time, double altitudeM, boolean gapBefore) {}
    public record AltitudeProfile(List<Altitude> points, Altitude peak) {}
    public record DailyMovement(long time, double km, long observedMillis, int segments, boolean gapBefore) {}
    public record MovementProfile(long maxGapMillis, List<DailyMovement> points) {}
    public record DailyDaylight(long time, int fixes, int nightFixes, Long firstNightAt, boolean gapBefore) {}
    public record DaylightProfile(List<DailyDaylight> points) {}
    public record LatitudeCrossing(double latitude, Crossing crossing,
            @JsonInclude(JsonInclude.Include.NON_NULL) CrossingLeg legFromPrevious) {
        LatitudeCrossing(double latitude, Crossing crossing) {
            this(latitude, crossing, null);
        }
    }
    public record Crossing(long time, double longitude, boolean estimated) {}
    public record CrossingLeg(double km, long observedMillis, List<CrossingGap> gaps, List<Distance> distancePoints) {}
    public record CrossingGap(long from, long to) {}
    public record CrossingRoute(Observation from, Observation to, List<List<Observation>> segments) {}
    public record DailyGroundSpeed(long time, double kmPerHour, long observedMillis, int segments, boolean gapBefore) {}
    public record DailyGroundSpeedProfile(long maxGapMillis, List<DailyGroundSpeed> points) {}
    public record GroundSpeed(long from, long to, double kmPerHour) {}
    enum SeparationAlignment { ELAPSED, CALENDAR }
    enum SeparationSampling { DAY_START, FIRST_AVAILABLE, CLOSEST }
    public record DailySeparation(long day, long leftTime, long rightTime, String leftPhase, String rightPhase, Double km) {}
    public record IntradayDistance(long offset, double km, boolean estimated) {}
    public record DayCoverage(List<PositionWindow> left, List<PositionWindow> right, List<PositionWindow> shared,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<List<IntradayDistance>> distance) {}
    public record Stopover(long from, long to, double longitude, double latitude, int observations) {}
    public record Profile(double totalKm, List<Distance> points, List<Stopover> stopovers,
            double stopoverRadiusKm, int stopoverMinHours) {}
}
