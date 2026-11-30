package io.github.cristiancalauz.airspace;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.data.Offset.offset;

import io.github.cristiancalauz.airspace.MigrationArchive.Observation;
import java.time.Duration;
import java.util.List;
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

    private static Observation fix(int hour, double longitude) {
        return new Observation(Duration.ofHours(hour).toMillis(), longitude, 0);
    }
}
