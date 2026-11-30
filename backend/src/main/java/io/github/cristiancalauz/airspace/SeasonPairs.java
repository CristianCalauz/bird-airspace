package io.github.cristiancalauz.airspace;

import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

final class SeasonPairs {
    private static final long DAY_MILLIS = Duration.ofDays(1).toMillis();
    private static final Comparator<JourneyAnalysis.DailySeparation> SAMPLE_ORDER = Comparator
            .comparingDouble((JourneyAnalysis.DailySeparation sample) -> sample.km())
            .thenComparingLong(JourneyAnalysis.DailySeparation::leftTime);
    private static final Comparator<Pair> PAIR_ORDER = Comparator.comparingDouble(Pair::km)
            .thenComparingLong(Pair::time).thenComparing(Pair::left).thenComparing(Pair::right);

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
        return new Index(tracks.size(), pairCount, List.copyOf(pairs));
    }

    private record PairSamples(String left, String right, List<JourneyAnalysis.DailySeparation> samples) {
        Pair result(JourneyAnalysis.DailySeparation sample) {
            return new Pair(left, right, sample.leftTime(), sample.day(), sample.km(),
                    sample.leftPhase().equals("estimated") || sample.rightPhase().equals("estimated"));
        }
    }

    static final class Index {
        private final List<PairSamples> pairs;
        private final Ranking wholeSeason;

        Index(int birdCount, int pairCount, List<PairSamples> pairs) {
            this.pairs = pairs;
            wholeSeason = new Ranking(birdCount, pairCount,
                    pairs.stream().map(pair -> pair.result(pair.samples().getFirst())).sorted(PAIR_ORDER).toList());
        }

        Ranking rank(String bird, LocalDate from, LocalDate through) {
            if (bird == null && from == null && through == null) return wholeSeason;
            long firstDay = from == null ? Long.MIN_VALUE : from.toEpochDay();
            long lastDay = through == null ? Long.MAX_VALUE : through.toEpochDay();
            var results = new ArrayList<Pair>();
            for (var pair : pairs) {
                if (bird != null && !bird.equals(pair.left()) && !bird.equals(pair.right())) continue;
                for (var sample : pair.samples()) {
                    long day = Math.floorDiv(sample.leftTime(), DAY_MILLIS);
                    if (day >= firstDay && day <= lastDay) {
                        results.add(pair.result(sample));
                        break;
                    }
                }
            }
            results.sort(PAIR_ORDER);
            int pairCount = bird == null ? wholeSeason.pairCount() : wholeSeason.birdCount() - 1;
            return new Ranking(wholeSeason.birdCount(), pairCount, List.copyOf(results));
        }
    }

    record Track(String key, MigrationArchive archive, MigrationArchive.Bird bird) {}
    public record Pair(String left, String right, long time, long day, double km, boolean estimated) {}
    public record Ranking(int birdCount, int pairCount, List<Pair> pairs) {}
}
