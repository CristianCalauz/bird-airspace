package io.github.cristiancalauz.airspace;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.data.Offset.offset;
import static io.github.cristiancalauz.airspace.JourneyAnalysis.SeparationAlignment.CALENDAR;
import static io.github.cristiancalauz.airspace.JourneyAnalysis.SeparationAlignment.ELAPSED;
import static io.github.cristiancalauz.airspace.JourneyAnalysis.SeparationSampling.CLOSEST;
import static io.github.cristiancalauz.airspace.JourneyAnalysis.SeparationSampling.DAY_START;
import static io.github.cristiancalauz.airspace.JourneyAnalysis.SeparationSampling.FIRST_AVAILABLE;

import io.github.cristiancalauz.airspace.MigrationArchive.Observation;
import io.github.cristiancalauz.airspace.MigrationArchive.PositionWindow;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

class JourneyAnalysisTest {
    @Test
    void measuresObservedDistanceAndReportsAnUninterruptedStay() {
        var observations = List.of(fix(0, 0), fix(6, 0.01), fix(12, 0.02), fix(18, 0.03),
                fix(24, 0.04), fix(30, 1), fix(42, 12), fix(48, 12.5));

        var result = JourneyAnalysis.profile(observations, Duration.ofHours(6).toMillis());

        assertThat(result.totalKm()).isCloseTo(166.79, offset(0.02));
        assertThat(result.points().get(6).gapBefore()).isTrue();
        assertThat(result.points().get(6).km()).isEqualTo(result.points().get(5).km());
        assertThat(result.stopovers()).containsExactly(new JourneyAnalysis.Stopover(
                0, Duration.ofHours(24).toMillis(), 0, 0, 5));
    }

    @Test
    void doesNotInferAStayAcrossMissingObservations() {
        var observations = List.of(fix(0, 0), fix(25, 0.001));

        var result = JourneyAnalysis.profile(observations, Duration.ofHours(6).toMillis());

        assertThat(result.totalKm()).isZero();
        assertThat(result.stopovers()).isEmpty();
    }

    @Test
    void breaksAltitudeAtMissingReadingsAndLongGaps() {
        var first = new Observation(0, 0, 0, 0.0);
        var firstPeak = new Observation(1, 0, 0, 150.0);
        var missing = new Observation(2, 0, 0);
        var laterPeak = new Observation(3, 0, 0, 150.0);
        var atLimit = new Observation(9, 0, 0, 120.0);
        var afterGap = new Observation(16, 0, 0, -5.0);
        var result = JourneyAnalysis.altitude(List.of(first, firstPeak, missing, laterPeak, atLimit, afterGap), 6);

        assertThat(result.points()).containsExactly(
                new JourneyAnalysis.Altitude(0, 0, false),
                new JourneyAnalysis.Altitude(1, 150, false),
                new JourneyAnalysis.Altitude(3, 150, true),
                new JourneyAnalysis.Altitude(9, 120, false),
                new JourneyAnalysis.Altitude(16, -5, true));
        assertThat(result.peak()).isEqualTo(result.points().get(1));
        assertThat(JourneyAnalysis.altitude(List.of(missing), 6))
                .isEqualTo(new JourneyAnalysis.AltitudeProfile(List.of(), null));
    }

    @Test
    void totalsDailyMovementWithoutBridgingMidnightOrLongGaps() {
        long hour = Duration.ofHours(1).toMillis();
        var observations = List.of(fix(-2, -50), fix(0, 0), fix(2, 1), fix(8, 1), fix(16, 100),
                fix(17, 101), fix(24, 109), fix(25, 110), fix(72, 5), fix(73, 5));
        var result = JourneyAnalysis.dailyMovement(observations, 6 * hour);

        assertThat(result.maxGapMillis()).isEqualTo(6 * hour);
        assertThat(result.points()).hasSize(3);
        var first = result.points().getFirst();
        assertThat(first.time()).isZero();
        assertThat(first.km()).isCloseTo(222.39, offset(0.01));
        assertThat(first.observedMillis()).isEqualTo(9 * hour);
        assertThat(first.segments()).isEqualTo(3);
        assertThat(first.gapBefore()).isFalse();
        var second = result.points().get(1);
        assertThat(second.time()).isEqualTo(24 * hour);
        assertThat(second.km()).isCloseTo(111.20, offset(0.01));
        assertThat(second.observedMillis()).isEqualTo(hour);
        assertThat(second.segments()).isEqualTo(1);
        assertThat(second.gapBefore()).isFalse();
        assertThat(result.points().getLast()).isEqualTo(new JourneyAnalysis.DailyMovement(72 * hour, 0, hour, 1, true));
    }

    @Test
    void countsRecordedNightFixesByUtcDayAndLeavesUnobservedDaysOpen() {
        long hour = Duration.ofHours(1).toMillis();
        var observations = List.of(fix(-1, 0), fix(0, 0), fix(2, 0), fix(12, 0), fix(36, 0), fix(72, 0));

        var result = JourneyAnalysis.dailyDaylight(observations);

        assertThat(result.points()).containsExactly(
                new JourneyAnalysis.DailyDaylight(-hour, 1, 1, -hour, false),
                new JourneyAnalysis.DailyDaylight(0, 3, 2, 0L, false),
                new JourneyAnalysis.DailyDaylight(36 * hour, 1, 0, null, false),
                new JourneyAnalysis.DailyDaylight(72 * hour, 1, 1, 72 * hour, true));
        assertThat(JourneyAnalysis.dailyDaylight(List.of()).points()).isEmpty();
    }

    @Test
    void findsTheFirstCrossingInTheRequestedDirectionAndSkipsLongGpsGaps() {
        long hour = Duration.ofHours(1).toMillis();
        var observations = List.of(new Observation(0, 3, 52), new Observation(2 * hour, 7, 48),
                new Observation(3 * hour, 9, 52), new Observation(5 * hour, 11, 48),
                new Observation(12 * hour, 13, 26), new Observation(18 * hour, 15, 24.5));

        assertThat(JourneyAnalysis.latitudeCrossings(observations, 6 * hour, false, List.of())).containsExactly(
                new JourneyAnalysis.LatitudeCrossing(50, new JourneyAnalysis.Crossing(hour, 5, true)),
                new JourneyAnalysis.LatitudeCrossing(38, null),
                new JourneyAnalysis.LatitudeCrossing(24.5, new JourneyAnalysis.Crossing(18 * hour, 15, false)),
                new JourneyAnalysis.LatitudeCrossing(10, null));
        assertThat(JourneyAnalysis.latitudeCrossings(observations, 6 * hour, true, List.of())).containsExactly(
                new JourneyAnalysis.LatitudeCrossing(10, null),
                new JourneyAnalysis.LatitudeCrossing(24.5, null),
                new JourneyAnalysis.LatitudeCrossing(38, null),
                new JourneyAnalysis.LatitudeCrossing(50, new JourneyAnalysis.Crossing(5 * hour / 2, 8, true)));
    }

    @Test
    void samplesTheEquatorAndSouthernLatitudes() {
        long hour = Duration.ofHours(1).toMillis();
        var observations = List.of(new Observation(0, 2, 1), new Observation(2 * hour, 6, -1),
                new Observation(5 * hour, 8, -3));

        assertThat(JourneyAnalysis.latitudeCrossings(observations, 6 * hour, false, List.of(0.0, -2.0))).containsExactly(
                new JourneyAnalysis.LatitudeCrossing(0, new JourneyAnalysis.Crossing(hour, 4, true)),
                new JourneyAnalysis.LatitudeCrossing(-2, new JourneyAnalysis.Crossing(7 * hour / 2, 7, true)));
        assertThat(JourneyAnalysis.latitudeCrossings(observations, 6 * hour, true, List.of(-2.0))).containsExactly(
                new JourneyAnalysis.LatitudeCrossing(-2, null));
    }

    @Test
    void measuresClippedCrossingLegsAndLeavesLongGpsGapsOut() {
        long hour = Duration.ofHours(1).toMillis();
        var points = new TreeMap<Long, Observation>();
        for (var fix : List.of(new Observation(0, 0, 1), new Observation(2 * hour, 0, -1),
                new Observation(4 * hour, 0, -1), new Observation(12 * hour, 0, -1.5),
                new Observation(14 * hour, 0, -2.5))) {
            points.put(fix.time(), fix);
        }
        var crossings = JourneyAnalysis.latitudeCrossings(points.values(), 6 * hour, false, List.of(0.0, -2.0, -3.0));
        var measured = JourneyAnalysis.withCrossingLegs(points, 6 * hour, crossings);
        var leg = measured.get(1).legFromPrevious();

        assertThat(measured.getFirst()).isEqualTo(crossings.getFirst());
        assertThat(measured.get(1).crossing()).isEqualTo(crossings.get(1).crossing());
        assertThat(measured.getLast()).isEqualTo(crossings.getLast());
        assertThat(leg.observedMillis()).isEqualTo(4 * hour);
        assertThat(leg.km()).isCloseTo(166.7926, offset(0.001));
        assertThat(leg.gaps()).containsExactly(new JourneyAnalysis.CrossingGap(4 * hour, 12 * hour));
        assertThat(leg.distancePoints()).extracting(JourneyAnalysis.Distance::time)
                .containsExactly(hour, 2 * hour, 4 * hour, 12 * hour, 13 * hour);
        assertThat(leg.distancePoints()).extracting(JourneyAnalysis.Distance::gapBefore)
                .containsExactly(false, false, false, true, false);
        assertThat(leg.distancePoints().getFirst().km()).isZero();
        assertThat(leg.distancePoints().get(2).km()).isEqualTo(leg.distancePoints().get(3).km());
        assertThat(leg.distancePoints().getLast().km()).isEqualTo(leg.km());

        var route = JourneyAnalysis.crossingRoute(points, measured.getFirst(), measured.get(1));
        assertThat(route.from()).isEqualTo(new Observation(hour, 0, 0));
        assertThat(route.to()).isEqualTo(new Observation(13 * hour, 0, -2));
        assertThat(route.segments()).containsExactly(
                List.of(route.from(), points.get(2 * hour), points.get(4 * hour)),
                List.of(points.get(12 * hour), route.to()));
    }

    @Test
    void measuresTwoBoundariesInsideOneSegmentAndRequiresChronologicalCrossings() {
        long hour = Duration.ofHours(1).toMillis();
        var points = new TreeMap<>(Map.of(0L, new Observation(0, 0, 3),
                6 * hour, new Observation(6 * hour, 0, -3)));
        var crossings = JourneyAnalysis.latitudeCrossings(points.values(), 6 * hour, false, List.of(2.0, -2.0));
        var measured = JourneyAnalysis.withCrossingLegs(points, 6 * hour, crossings);
        var leg = measured.getLast().legFromPrevious();

        assertThat(leg.observedMillis()).isEqualTo(4 * hour);
        assertThat(leg.km()).isCloseTo(444.7803, offset(0.001));
        assertThat(leg.gaps()).isEmpty();
        assertThat(leg.distancePoints()).containsExactly(new JourneyAnalysis.Distance(hour, 0, false),
                new JourneyAnalysis.Distance(5 * hour, leg.km(), false));
        assertThat(JourneyAnalysis.withCrossingLegs(points, 6 * hour, crossings.reversed())).isEqualTo(crossings.reversed());
    }

    @Test
    void keepsTheFixBetweenConsecutiveGapsAsTheirSharedBoundary() {
        long hour = Duration.ofHours(1).toMillis();
        var points = new TreeMap<Long, Observation>();
        for (var fix : List.of(new Observation(0, 0, 1), new Observation(hour, 0, 0),
                new Observation(9 * hour, 0, -1), new Observation(17 * hour, 0, -2),
                new Observation(18 * hour, 0, -4))) {
            points.put(fix.time(), fix);
        }
        var crossings = JourneyAnalysis.latitudeCrossings(points.values(), 6 * hour, false, List.of(0.0, -3.0));
        var measured = JourneyAnalysis.withCrossingLegs(points, 6 * hour, crossings);
        var leg = measured.getLast().legFromPrevious();

        assertThat(leg.observedMillis()).isEqualTo(hour / 2);
        assertThat(leg.gaps()).containsExactly(new JourneyAnalysis.CrossingGap(hour, 9 * hour),
                new JourneyAnalysis.CrossingGap(9 * hour, 17 * hour));
        var route = JourneyAnalysis.crossingRoute(points, measured.getFirst(), measured.getLast());
        assertThat(route.segments()).containsExactly(
                List.of(route.from()), List.of(points.get(9 * hour)), List.of(points.get(17 * hour), route.to()));
    }

    @Test
    void omitsDaysWithoutAContributingSegment() {
        assertThat(JourneyAnalysis.dailyMovement(List.of(fix(23, 0), fix(24, 1)), Duration.ofHours(6).toMillis()).points())
                .isEmpty();
    }

    @Test
    void averagesGroundSpeedBetweenFixesAndSkipsLongOrZeroDurationIntervals() {
        long hour = Duration.ofHours(1).toMillis();
        var observations = List.of(fix(23, 0), fix(25, 1), fix(31, 1), fix(31, 1),
                new Observation(37 * hour + 1, 2, 0), fix(38, 3));

        var segments = JourneyAnalysis.groundSpeed(observations, 6 * hour);

        assertThat(segments).hasSize(3);
        assertThat(segments.getFirst().from()).isEqualTo(23 * hour);
        assertThat(segments.getFirst().to()).isEqualTo(25 * hour);
        assertThat(segments.getFirst().kmPerHour()).isCloseTo(55.5975, offset(0.001));
        assertThat(segments.get(1)).isEqualTo(new JourneyAnalysis.GroundSpeed(25 * hour, 31 * hour, 0));
        assertThat(segments.getLast().from()).isEqualTo(37 * hour + 1);
        assertThat(segments.getLast().kmPerHour()).isCloseTo(111.195, offset(0.001));
        assertThat(JourneyAnalysis.groundSpeed(List.of(fix(23, 0)), 6 * hour)).isEmpty();
    }

    @Test
    void weightsDailyGroundSpeedBySampledHoursAndPreservesGaps() {
        long hour = Duration.ofHours(1).toMillis();
        var observations = List.of(fix(0, 0), fix(1, 1), fix(6, 1), fix(14, 5), fix(15, 6),
                fix(23, 6), fix(24, 70), fix(48, 70), fix(49, 70));

        var movement = JourneyAnalysis.dailyMovement(observations, 6 * hour);
        var result = JourneyAnalysis.dailyGroundSpeed(movement);

        assertThat(result.maxGapMillis()).isEqualTo(6 * hour);
        assertThat(result.points()).hasSize(2);
        var first = result.points().getFirst();
        assertThat(first.time()).isZero();
        assertThat(first.kmPerHour()).isCloseTo(31.77, offset(0.01));
        assertThat(first.observedMillis()).isEqualTo(7 * hour);
        assertThat(first.segments()).isEqualTo(3);
        assertThat(first.gapBefore()).isFalse();
        assertThat(result.points().getLast()).isEqualTo(new JourneyAnalysis.DailyGroundSpeed(48 * hour, 0, hour, 1, true));
    }

    @Test
    void samplesSharedElapsedDaysWithTheReplayInterpolationAndGapRule() {
        var first = archive(fix(0, 0), fix(21, 2), fix(27, 4), fix(72, 12), fix(96, 16));
        var second = archive(fix(10, 1), fix(34, 4), fix(58, 7), fix(82, 12));
        var samples = JourneyAnalysis.separation(first, first.catalogue().birds().getFirst(),
                second, second.catalogue().birds().getFirst(), DAY_START, ELAPSED);

        assertThat(samples).extracting(JourneyAnalysis.DailySeparation::day).containsExactly(0L, 1L, 2L, 3L);
        assertThat(samples).extracting(JourneyAnalysis.DailySeparation::leftPhase)
                .containsExactly("recorded", "estimated", "gap", "recorded");
        assertThat(samples).extracting(JourneyAnalysis.DailySeparation::rightPhase).containsOnly("recorded");
        assertThat(samples.get(1).leftTime()).isEqualTo(Duration.ofHours(24).toMillis());
        assertThat(samples.get(1).rightTime()).isEqualTo(Duration.ofHours(34).toMillis());
        assertThat(samples.get(0).km()).isCloseTo(111.195, offset(0.001));
        assertThat(samples.get(1).km()).isCloseTo(111.195, offset(0.001));
        assertThat(samples.get(2).km()).isNull();
        assertThat(samples.getLast().km()).isZero();
    }

    @Test
    void findsTheFirstSharedPositionInsideEachDayWithoutCrossingTheShorterTrackEnd() {
        var first = archive(fix(0, 0), fix(25, 1), fix(31, 2), fix(56, 3), fix(70, 4), fix(80, 5));
        var second = archive(fix(10, 0), fix(37, 3), fix(41, 4), fix(60, 5), fix(61, 6), fix(82, 7));
        var samples = JourneyAnalysis.separation(first, first.catalogue().birds().getFirst(),
                second, second.catalogue().birds().getFirst(), FIRST_AVAILABLE, ELAPSED);

        assertThat(samples).hasSize(4);
        assertThat(samples.get(1).leftTime()).isEqualTo(Duration.ofHours(27).toMillis());
        assertThat(samples.get(1).rightTime()).isEqualTo(Duration.ofHours(37).toMillis());
        assertThat(samples.get(1).leftPhase()).isEqualTo("estimated");
        assertThat(samples.get(1).rightPhase()).isEqualTo("recorded");
        assertThat(samples.get(1).km()).isNotNull();
        assertThat(samples.get(2).leftTime()).isEqualTo(Duration.ofHours(48).toMillis());
        assertThat(samples.get(2).km()).isNull();
        assertThat(samples.get(3).km()).isNull();
    }

    @Test
    void calendarSeparationUsesOneUtcTimeAndClipsToTheSharedRecordingSpan() {
        var first = archive(fix(0, 0), fix(20, 2), fix(26, 4), fix(54, 6), fix(77, 12));
        var second = archive(fix(10, 0), fix(22, 5), fix(28, 6), fix(64, 8), fix(76, 11), fix(78, 13));
        var left = first.catalogue().birds().getFirst();
        var right = second.catalogue().birds().getFirst();
        var samples = JourneyAnalysis.separation(first, left, second, right, FIRST_AVAILABLE, CALENDAR);

        assertThat(samples).extracting(JourneyAnalysis.DailySeparation::day).containsExactly(0L, 1L, 2L, 3L);
        assertThat(samples).extracting(JourneyAnalysis.DailySeparation::leftTime)
                .containsExactly(fix(22, 0).time(), fix(24, 0).time(), fix(48, 0).time(), fix(77, 0).time());
        assertThat(samples).allSatisfy(sample -> assertThat(sample.rightTime()).isEqualTo(sample.leftTime()));
        assertThat(samples.get(0).leftPhase()).isEqualTo("estimated");
        assertThat(samples.get(0).rightPhase()).isEqualTo("recorded");
        assertThat(samples.get(2).km()).isNull();
        assertThat(samples.getLast().km()).isZero();

        var dayStart = JourneyAnalysis.separation(first, left, second, right, DAY_START, CALENDAR).getFirst();
        assertThat(dayStart.leftTime()).isEqualTo(right.start());
        assertThat(dayStart.km()).isNull();

        var disjoint = archive(fix(8, 1), fix(9, 4));
        assertThat(JourneyAnalysis.separation(disjoint, disjoint.catalogue().birds().getFirst(), second, right, FIRST_AVAILABLE, CALENDAR))
                .isEmpty();
    }

    @Test
    void closestSeparationUsesHourlySamplesAndBoundariesAndKeepsTheEarlierTie() {
        long boundary = Duration.ofHours(26).plusMinutes(30).toMillis();
        var first = archive(fix(0, 0), fix(1, 0), fix(2, 0), fix(3, 0), fix(26, 0), fix(29, 0), fix(72, 0));
        var second = archive(fix(0, 2), fix(1, 1), fix(2, 1), fix(3, 2), new Observation(boundary, 0.25, 0),
                fix(29, 0.5), fix(72, 0));
        var samples = JourneyAnalysis.separation(first, first.catalogue().birds().getFirst(),
                second, second.catalogue().birds().getFirst(), CLOSEST, CALENDAR);

        assertThat(samples).extracting(JourneyAnalysis.DailySeparation::leftTime)
                .containsExactly(fix(1, 0).time(), boundary, fix(48, 0).time(), fix(72, 0).time());
        assertThat(samples).allSatisfy(point -> assertThat(point.rightTime()).isEqualTo(point.leftTime()));
        assertThat(samples.getFirst().km()).isCloseTo(111.195, offset(0.001));
        assertThat(samples.get(1).leftPhase()).isEqualTo("estimated");
        assertThat(samples.get(1).rightPhase()).isEqualTo("recorded");
        assertThat(samples.get(1).km()).isCloseTo(27.799, offset(0.001));
        assertThat(samples.get(2).km()).isNull();
        assertThat(samples.getLast().km()).isZero();
    }

    @Test
    void clipsAndIntersectsCoverageWhileKeepingIsolatedFixes() {
        var first = archive(fix(0, 0), fix(21, 1), fix(27, 2), fix(36, 3), fix(44, 4), fix(49, 5));
        var second = archive(fix(10, 0), fix(32, 1), fix(35, 2), fix(46, 3), fix(47, 4), fix(53, 5), fix(58, 6));
        var left = first.catalogue().birds().getFirst();
        var right = second.catalogue().birds().getFirst();
        long hour = Duration.ofHours(1).toMillis();
        long dayEnd = 24 * hour - 1;
        var isolated = new PositionWindow(12 * hour, 12 * hour);
        var evening = new PositionWindow(20 * hour, dayEnd);

        var result = JourneyAnalysis.dayCoverage(first, left, second, right, 1, true, ELAPSED);
        assertThat(result.left()).containsExactly(new PositionWindow(0, 3 * hour), isolated, evening);
        assertThat(result.right()).containsExactly(new PositionWindow(0, hour), new PositionWindow(12 * hour, dayEnd));
        assertThat(result.shared()).containsExactly(new PositionWindow(0, hour), isolated, evening);
        assertThat(result.distance().get(0)).extracting(JourneyAnalysis.IntradayDistance::offset).containsExactly(0L, hour);
        assertThat(result.distance().get(1)).singleElement().satisfies(point -> {
            assertThat(point.offset()).isEqualTo(12 * hour);
            assertThat(point.estimated()).isFalse();
            assertThat(point.km()).isZero();
        });
        assertThat(result.distance().get(2)).extracting(JourneyAnalysis.IntradayDistance::offset)
                .containsExactly(20 * hour, 21 * hour, 22 * hour, 23 * hour, dayEnd);
        assertThat(result.distance().get(2).getLast().estimated()).isTrue();

        var finalDay = JourneyAnalysis.dayCoverage(first, left, second, right, 2, false, ELAPSED);
        assertThat(finalDay.left()).containsExactly(new PositionWindow(0, hour));
        assertThat(finalDay.right()).containsExactly(new PositionWindow(0, 0));
        assertThat(finalDay.shared()).containsExactly(new PositionWindow(0, 0));
        assertThat(finalDay.distance()).isNull();
    }

    @Test
    void calendarCoverageIntersectsTracksAtUtcTimesAndSamplesFromMidnight() {
        var first = archive(fix(0, 0), fix(21, 1), fix(27, 2), fix(36, 3), fix(44, 4), fix(49, 5));
        var second = archive(fix(10, 0), fix(23, 1), fix(26, 2), fix(36, 3), fix(45, 4), fix(50, 5));
        var left = first.catalogue().birds().getFirst();
        var right = second.catalogue().birds().getFirst();
        long hour = Duration.ofHours(1).toMillis();
        long last = 24 * hour - 1;
        var isolated = new PositionWindow(12 * hour, 12 * hour);
        var coverage = JourneyAnalysis.dayCoverage(first, left, second, right, 1, true, CALENDAR);

        assertThat(JourneyAnalysis.lastSharedDay(left, right, CALENDAR)).isEqualTo(2);
        assertThat(coverage.left()).containsExactly(new PositionWindow(0, 3 * hour), isolated, new PositionWindow(20 * hour, last));
        assertThat(coverage.right()).containsExactly(new PositionWindow(0, 2 * hour), isolated, new PositionWindow(21 * hour, last));
        assertThat(coverage.shared()).containsExactly(new PositionWindow(0, 2 * hour), isolated, new PositionWindow(21 * hour, last));
        assertThat(coverage.distance().get(0)).extracting(JourneyAnalysis.IntradayDistance::offset).containsExactly(0L, hour, 2 * hour);
        assertThat(coverage.distance().get(1)).containsExactly(new JourneyAnalysis.IntradayDistance(12 * hour, 0, false));
        assertThat(coverage.distance().getLast().getLast().offset()).isEqualTo(last);

        var finalDay = JourneyAnalysis.dayCoverage(first, left, second, right, 2, false, CALENDAR);
        assertThat(finalDay.shared()).containsExactly(new PositionWindow(0, hour));
        assertThat(finalDay.distance()).isNull();
    }

    private static MigrationArchive archive(Observation... fixes) {
        var observations = new TreeMap<Long, Observation>();
        for (var fix : fixes) {
            observations.put(fix.time(), fix);
        }
        return new MigrationArchive(Map.of("bird", new MigrationArchive.Track("Bird", observations)));
    }

    private static Observation fix(int hour, double longitude) {
        return new Observation(Duration.ofHours(hour).toMillis(), longitude, 0);
    }
}
