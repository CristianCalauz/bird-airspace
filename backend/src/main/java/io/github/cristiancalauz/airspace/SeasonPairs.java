package io.github.cristiancalauz.airspace;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

final class SeasonPairs {
    private static final Comparator<JourneyAnalysis.DailySeparation> SAMPLE_ORDER = Comparator
            .comparingDouble((JourneyAnalysis.DailySeparation sample) -> sample.km())
            .thenComparingLong(JourneyAnalysis.DailySeparation::leftTime);
    private static final Comparator<Pair> PAIR_ORDER = Comparator.comparingDouble(Pair::km)
            .thenComparingLong(Pair::time).thenComparing(Pair::left).thenComparing(Pair::right);

    private SeasonPairs() {}

    static Ranking rank(List<Track> tracks) {
        var ranked = new ArrayList<Pair>();
        int pairCount = 0;
        for (int i = 0; i < tracks.size(); i++) {
            for (int j = i + 1; j < tracks.size(); j++) {
                pairCount++;
                closest(tracks.get(i), tracks.get(j)).ifPresent(ranked::add);
            }
        }
        ranked.sort(PAIR_ORDER);
        return new Ranking(tracks.size(), pairCount, List.copyOf(ranked));
    }

    private static Optional<Pair> closest(Track left, Track right) {
        return JourneyAnalysis.separation(left.archive(), left.bird(), right.archive(), right.bird(),
                        JourneyAnalysis.SeparationSampling.CLOSEST, JourneyAnalysis.SeparationAlignment.CALENDAR).stream()
                .filter(sample -> sample.km() != null)
                .min(SAMPLE_ORDER)
                .map(sample -> new Pair(left.key(), right.key(), sample.leftTime(), sample.day(), sample.km(),
                        sample.leftPhase().equals("estimated") || sample.rightPhase().equals("estimated")));
    }

    record Track(String key, MigrationArchive archive, MigrationArchive.Bird bird) {}
    public record Pair(String left, String right, long time, long day, double km, boolean estimated) {}
    public record Ranking(int birdCount, int pairCount, List<Pair> pairs) {}
}
