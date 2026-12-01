package io.github.cristiancalauz.airspace;

import java.time.LocalDate;

final class Sunlight {
    private static final long MINUTES_PER_DAY = 1_440;

    private Sunlight() {}

    static boolean isDaylight(long time, double longitude, double latitude) {
        long minute = Math.floorDiv(time, 60_000);
        long utcMinute = Math.floorMod(minute, MINUTES_PER_DAY);
        var date = LocalDate.ofEpochDay(Math.floorDiv(minute, MINUTES_PER_DAY));
        // Match the map's NOAA fractional-year approximation at the start of the UTC minute.
        double angle = 2 * Math.PI * (date.getDayOfYear() - 1 + (utcMinute - 720) / 1440.0) / date.lengthOfYear();
        double sin = Math.sin(angle);
        double cos = Math.cos(angle);
        double sin2 = Math.sin(2 * angle);
        double cos2 = Math.cos(2 * angle);
        double equationOfTime = 229.18 * (0.000075 + 0.001868 * cos - 0.032077 * sin
                - 0.014615 * cos2 - 0.040849 * sin2);
        double declination = 0.006918 - 0.399912 * cos + 0.070257 * sin
                - 0.006758 * cos2 + 0.000907 * sin2
                - 0.002697 * Math.cos(3 * angle) + 0.00148 * Math.sin(3 * angle);
        double subsolarLongitude = 180 - (utcMinute + equationOfTime) / 4;
        double latitudeRadians = Math.toRadians(latitude);
        double zenithCosine = Math.sin(latitudeRadians) * Math.sin(declination)
                + Math.cos(latitudeRadians) * Math.cos(declination)
                * Math.cos(Math.toRadians(longitude - subsolarLongitude));
        return zenithCosine >= 0;
    }
}
