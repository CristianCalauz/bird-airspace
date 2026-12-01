package io.github.cristiancalauz.airspace;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class SunlightTest {
    @Test
    void followsSeasonAndLongitudeAtTheGeometricHorizon() {
        long summer = Instant.parse("2024-06-21T12:00:00Z").toEpochMilli();
        long winter = Instant.parse("2024-12-21T12:00:00Z").toEpochMilli();
        long midnight = Instant.parse("2024-06-21T00:00:00Z").toEpochMilli();

        assertThat(Sunlight.isDaylight(summer, 0, 85)).isTrue();
        assertThat(Sunlight.isDaylight(winter, 0, 85)).isFalse();
        assertThat(Sunlight.isDaylight(summer, 0, 0)).isTrue();
        assertThat(Sunlight.isDaylight(summer, 180, 0)).isFalse();
        assertThat(Sunlight.isDaylight(midnight, 179.9, 0)).isTrue();
        assertThat(Sunlight.isDaylight(midnight, -179.9, 0)).isTrue();
    }

    @Test
    void usesTheStartOfTheReplayMinute() {
        long minute = Instant.parse("2024-03-20T06:07:00Z").toEpochMilli();

        assertThat(Sunlight.isDaylight(minute, 0, 0)).isFalse();
        assertThat(Sunlight.isDaylight(minute + 59_999, 0, 0)).isFalse();
        assertThat(Sunlight.isDaylight(minute + 60_000, 0, 0)).isTrue();
    }
}
