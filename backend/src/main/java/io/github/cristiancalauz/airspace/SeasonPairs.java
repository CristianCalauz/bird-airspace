package io.github.cristiancalauz.airspace;

import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

final class SeasonPairs {
    private static final long DAY_MILLIS = Duration.ofDays(1).toMillis();
    private static final Comparator<JourneyAnalysis.DailySeparation> SAMPLE_ORDER = Comparator
            .comparingDouble((JourneyAnalysis.DailySeparation sample) -> sample.km())
            .thenComparingLong(JourneyAnalysis.DailySeparation::leftTime);
    private static final Comparator<Pair> PAIR_ORDER = Comparator.comparingDouble(Pair::km)
            .thenComparingLong(Pair::time).thenComparing(Pair::left).thenComparing(Pair::right);
    private static final Comparator<RecurringPair> RECURRENCE_ORDER = Comparator.comparingInt(RecurringPair::closeDays)
            .reversed().thenComparing(RecurringPair::closest, PAIR_ORDER);

    private SeasonPairs() {}

    static Index index(List<Track> tracks) {
        var pairs = new ArrayList<PairSamples>();
        int pairCount = 0;
        for (int i = 0; i < tracks.size(); i++) {
            for (int j = i + 1; j < tracks.size(); j++) {
                pairCount++;
                var left = tracks.get(i);
                var right = tracks.get(j);
                var samples = JourneyAnalysis.separation(left.archive(), left.bird(), right.archive(), right.bird(),
                                JourneyAnalysis.SeparationSampling.CLOSEST, JourneyAnalysis.SeparationAlignment.CALENDAR).stream()
                        .filter(sample -> sample.km() != null).sorted(SAMPLE_ORDER).toList();
                if (!samples.isEmpty()) pairs.add(new PairSamples(left.key(), right.key(), samples));
            }
        }
        long firstDay = tracks.stream().mapToLong(track -> utcDay(track.bird().start())).min().orElse(0);
        long lastDay = tracks.stream().mapToLong(track -> utcDay(track.bird().end())).max().orElse(-1);
        return new Index(tracks.size(), pairCount, List.copyOf(pairs), firstDay, lastDay);
    }

    private static long utcDay(long time) {
        return Math.floorDiv(time, DAY_MILLIS);
    }

    private record PairSamples(String left, String right, List<JourneyAnalysis.DailySeparation> samples) {
        boolean matches(String bird) {
            return bird == null || bird.equals(left) || bird.equals(right);
        }

        Pair result(JourneyAnalysis.DailySeparation sample) {
            return new Pair(left, right, sample.leftTime(), sample.day(), sample.km(),
                    sample.leftPhase().equals("estimated") || sample.rightPhase().equals("estimated"));
        }
    }

    static final class Index {
        private final List<PairSamples> pairs;
        private final Ranking wholeSeason;
        private final long firstDay;
        private final long lastDay;

        Index(int birdCount, int pairCount, List<PairSamples> pairs, long firstDay, long lastDay) {
            this.pairs = pairs;
            this.firstDay = firstDay;
            this.lastDay = lastDay;
            wholeSeason = new Ranking(birdCount, pairCount,
                    pairs.stream().map(pair -> pair.result(pair.samples().getFirst())).sorted(PAIR_ORDER).toList());
        }

        Ranking rank(String bird, LocalDate from, LocalDate through) {
            if (bird == null && from == null && through == null) return wholeSeason;
            long firstDay = from == null ? Long.MIN_VALUE : from.toEpochDay();
            long lastDay = through == null ? Long.MAX_VALUE : through.toEpochDay();
            var results = new ArrayList<Pair>();
            for (var pair : pairs) {
                if (!pair.matches(bird)) continue;
                for (var sample : pair.samples()) {
                    long day = utcDay(sample.leftTime());
                    if (day >= firstDay && day <= lastDay) {
                        results.add(pair.result(sample));
                        break;
                    }
                }
            }
            results.sort(PAIR_ORDER);
            return new Ranking(wholeSeason.birdCount(), possiblePairs(bird), List.copyOf(results));
        }

        DailyCounts dailyCounts(String bird, LocalDate from, LocalDate through) {
            long start = boundedStart(from);
            long end = boundedEnd(through);
            if (start > end) return new DailyCounts(possiblePairs(bird), List.of());
            var totals = new Tally[Math.toIntExact(end - start + 1)];
            Arrays.setAll(totals, ignored -> new Tally());
            for (var pair : pairs) {
                if (!pair.matches(bird)) continue;
                for (var sample : pair.samples()) {
                    long date = utcDay(sample.leftTime());
                    if (date >= start && date <= end) totals[(int) (date - start)].count(sample.km());
                }
            }
            var days = new ArrayList<DayCounts>(totals.length);
            for (int offset = 0; offset < totals.length; offset++) {
                var day = totals[offset];
                days.add(new DayCounts(LocalDate.ofEpochDay(start + offset).toString(),
                        day.sampled, day.within1Km, day.within10Km, day.within100Km));
            }
            return new DailyCounts(possiblePairs(bird), List.copyOf(days));
        }

        Recurrence recurrence(String bird, LocalDate from, LocalDate through, double withinKm) {
            long start = boundedStart(from);
            long end = boundedEnd(through);
            var results = new ArrayList<RecurringPair>();
            for (var pair : pairs) {
                if (!pair.matches(bird)) continue;
                JourneyAnalysis.DailySeparation closest = null;
                int sampledDays = 0;
                int closeDays = 0;
                for (var sample : pair.samples()) {
                    long date = utcDay(sample.leftTime());
                    if (date < start || date > end) continue;
                    sampledDays++;
                    if (sample.km() <= withinKm) {
                        closeDays++;
                        if (closest == null) closest = sample;
                    }
                }
                if (closest != null) results.add(new RecurringPair(pair.result(closest), closeDays, sampledDays));
            }
            results.sort(RECURRENCE_ORDER);
            return new Recurrence(withinKm, possiblePairs(bird), List.copyOf(results));
        }

        PairHistory history(String left, String right, LocalDate from, LocalDate through, double withinKm) {
            long start = boundedStart(from);
            long end = boundedEnd(through);
            if (start > end) return new PairHistory(withinKm, 0, List.of());

            var byDay = new Pair[Math.toIntExact(end - start + 1)];
            pairs.stream().filter(pair -> pair.matches(left) && pair.matches(right)).findFirst().ifPresent(pair -> {
                for (var sample : pair.samples()) {
                    long date = utcDay(sample.leftTime());
                    if (date >= start && date <= end) byDay[(int) (date - start)] = pair.result(sample);
                }
            });

            int run = 0;
            int longestRun = 0;
            var days = new ArrayList<PairDay>(byDay.length);
            for (int offset = 0; offset < byDay.length; offset++) {
                var sample = byDay[offset];
                boolean close = sample != null && sample.km() <= withinKm;
                run = close ? run + 1 : 0;
                longestRun = Math.max(longestRun, run);
                days.add(new PairDay(LocalDate.ofEpochDay(start + offset).toString(), sample, close));
            }
            return new PairHistory(withinKm, longestRun, List.copyOf(days));
        }

        private long boundedStart(LocalDate from) {
            return from == null ? firstDay : Math.max(firstDay, from.toEpochDay());
        }

        private long boundedEnd(LocalDate through) {
            return through == null ? lastDay : Math.min(lastDay, through.toEpochDay());
        }

        private int possiblePairs(String bird) {
            return bird == null ? wholeSeason.pairCount() : wholeSeason.birdCount() - 1;
        }
    }

    private static final class Tally {
        int sampled;
        int within1Km;
        int within10Km;
        int within100Km;

        void count(double km) {
            sampled++;
            if (km <= 1) within1Km++;
            if (km <= 10) within10Km++;
            if (km <= 100) within100Km++;
        }
    }

    record Track(String key, MigrationArchive archive, MigrationArchive.Bird bird) {}
    public record Pair(String left, String right, long time, long day, double km, boolean estimated) {}
    public record Ranking(int birdCount, int pairCount, List<Pair> pairs) {}
    public record DayCounts(String date, int sampledPairs, int within1Km, int within10Km, int within100Km) {}
    public record DailyCounts(int pairCount, List<DayCounts> days) {}
    public record RecurringPair(Pair closest, int closeDays, int sampledDays) {}
    public record Recurrence(double withinKm, int pairCount, List<RecurringPair> pairs) {}
    public record PairDay(String date, Pair sample, boolean close) {}
    public record PairHistory(double withinKm, int longestRun, List<PairDay> days) {}
}
