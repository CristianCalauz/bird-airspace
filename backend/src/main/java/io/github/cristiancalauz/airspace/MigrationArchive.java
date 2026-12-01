package io.github.cristiancalauz.airspace;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Optional;
import java.util.TreeMap;

final class MigrationArchive {
    private static final long MAX_GAP_MILLIS = 6 * 60 * 60 * 1000L;

    private final Map<String, Track> tracks;
    private final Catalogue catalogue;

    MigrationArchive(Map<String, Track> importedTracks) {
        var indexedTracks = new LinkedHashMap<String, Track>();
        var birds = new ArrayList<Bird>();
        long start = Long.MAX_VALUE;
        long end = Long.MIN_VALUE;
        int count = 0;
        double west = 180, south = 90, east = -180, north = -90;

        for (var entry : importedTracks.entrySet()) {
            var observations = new TreeMap<>(entry.getValue().observations());
            var track = new Track(entry.getValue().name(), Collections.unmodifiableNavigableMap(observations));
            indexedTracks.put(entry.getKey(), track);
            long first = observations.firstKey();
            long last = observations.lastKey();
            birds.add(new Bird(entry.getKey(), track.name(), first, last, observations.size()));
            start = Math.min(start, first);
            end = Math.max(end, last);
            count += observations.size();
            for (var point : observations.values()) {
                west = Math.min(west, point.longitude());
                south = Math.min(south, point.latitude());
                east = Math.max(east, point.longitude());
                north = Math.max(north, point.latitude());
            }
        }

        tracks = Map.copyOf(indexedTracks);
        catalogue = new Catalogue(start, end, MAX_GAP_MILLIS, count,
                new Bounds(west, south, east, north), List.copyOf(birds));
    }

    Catalogue catalogue() {
        return catalogue;
    }

    Optional<Bird> bird(String id) {
        return catalogue.birds().stream().filter(bird -> bird.id().equals(id)).findFirst();
    }

    Optional<List<Observation>> observations(String birdId, long from, long to) {
        var track = tracks.get(birdId);
        if (track == null) {
            return Optional.empty();
        }
        return Optional.of(List.copyOf(track.observations().subMap(from, true, to, true).values()));
    }

    Optional<JourneyAnalysis.Profile> journey(String birdId) {
        var track = tracks.get(birdId);
        return Optional.ofNullable(track)
                .map(present -> JourneyAnalysis.profile(List.copyOf(present.observations().values()), MAX_GAP_MILLIS));
    }

    Optional<JourneyAnalysis.AltitudeProfile> altitude(String birdId) {
        return Optional.ofNullable(tracks.get(birdId))
                .map(track -> JourneyAnalysis.altitude(track.observations().values(), MAX_GAP_MILLIS));
    }

    Optional<JourneyAnalysis.MovementProfile> dailyMovement(String birdId) {
        return Optional.ofNullable(tracks.get(birdId))
                .map(track -> JourneyAnalysis.dailyMovement(track.observations().values(), MAX_GAP_MILLIS));
    }

    Optional<JourneyAnalysis.DaylightProfile> dailyDaylight(String birdId) {
        return Optional.ofNullable(tracks.get(birdId))
                .map(track -> JourneyAnalysis.dailyDaylight(track.observations().values()));
    }

    Optional<List<JourneyAnalysis.GroundSpeed>> groundSpeed(String birdId) {
        return Optional.ofNullable(tracks.get(birdId))
                .map(track -> JourneyAnalysis.groundSpeed(track.observations().values(), MAX_GAP_MILLIS));
    }

    Optional<List<JourneyAnalysis.LatitudeCrossing>> latitudeCrossings(String birdId, boolean northbound, List<Double> latitudes,
            boolean includeLegs) {
        return Optional.ofNullable(tracks.get(birdId))
                .map(track -> {
                    var points = track.observations();
                    var crossings = JourneyAnalysis.latitudeCrossings(points.values(), MAX_GAP_MILLIS, northbound, latitudes);
                    return includeLegs ? JourneyAnalysis.withCrossingLegs(points, MAX_GAP_MILLIS, crossings) : crossings;
                });
    }

    Optional<JourneyAnalysis.CrossingRoute> crossingRoute(String birdId, boolean northbound, List<Double> latitudes) {
        return latitudeCrossings(birdId, northbound, latitudes, true).flatMap(marks -> {
            var finish = marks.getLast();
            if (finish.legFromPrevious() == null) return Optional.empty();
            return Optional.of(JourneyAnalysis.crossingRoute(tracks.get(birdId).observations(), marks.getFirst(), finish));
        });
    }

    Map<String, Position> positionsAt(long time) {
        var result = new LinkedHashMap<String, Position>();
        for (var bird : catalogue.birds()) {
            result.put(bird.id(), positionAt(bird.id(), time));
        }
        return result;
    }

    Position positionAt(String birdId, long time) {
        return positionAt(tracks.get(birdId).observations(), time);
    }

    Long nextPositionTime(String birdId, long time) {
        var points = tracks.get(birdId).observations();
        var next = points.ceilingKey(time);
        if (next == null || next == time) return next;
        var previous = points.floorKey(time);
        return previous != null && canInterpolate(previous, next) ? time : next;
    }

    List<PositionWindow> positionWindows(String birdId, long from, long through) {
        var points = tracks.get(birdId).observations();
        // The fixes outside the window can bracket an interpolated position inside it.
        var before = points.lowerKey(from);
        var after = points.higherKey(through);
        var times = points.subMap(before == null ? from : before, true, after == null ? through : after, true)
                .navigableKeySet().iterator();
        if (!times.hasNext()) return List.of();

        var windows = new ArrayList<PositionWindow>();
        long first = times.next();
        long last = first;
        while (times.hasNext()) {
            long time = times.next();
            if (!canInterpolate(last, time)) {
                addWindow(windows, first, last, from, through);
                first = time;
            }
            last = time;
        }
        addWindow(windows, first, last, from, through);
        return List.copyOf(windows);
    }

    private static void addWindow(List<PositionWindow> windows, long first, long last, long from, long through) {
        long start = Math.max(first, from);
        long end = Math.min(last, through);
        if (start <= end) windows.add(new PositionWindow(start, end));
    }

    private static Position positionAt(NavigableMap<Long, Observation> points, long time) {
        var entry = points.floorEntry(time);
        if (entry == null) {
            return new Position("waiting", null, null);
        }
        var a = entry.getValue();
        if (a.time() == time) {
            return Position.atFix("recorded", a);
        }
        var next = points.higherEntry(time);
        if (next == null) {
            return Position.atFix("ended", a);
        }
        var b = next.getValue();
        long interval = b.time() - a.time();
        if (!canInterpolate(a.time(), b.time())) {
            return Position.atFix("gap", a);
        }
        double fraction = (double) (time - a.time()) / interval;
        return new Position("estimated", List.of(
                a.longitude() + (b.longitude() - a.longitude()) * fraction,
                a.latitude() + (b.latitude() - a.latitude()) * fraction), a);
    }

    private static boolean canInterpolate(long from, long to) {
        return to - from <= MAX_GAP_MILLIS;
    }

    record Track(String name, NavigableMap<Long, Observation> observations) {}

    public record PositionWindow(long from, long through) {}

    public record Observation(long time, double longitude, double latitude,
            @JsonInclude(JsonInclude.Include.NON_NULL) Double altitudeM) {
        Observation(long time, double longitude, double latitude) {
            this(time, longitude, latitude, null);
        }
    }
    public record Position(String phase, List<Double> coordinates, Observation lastFix) {
        private static Position atFix(String phase, Observation observation) {
            return new Position(phase, List.of(observation.longitude(), observation.latitude()), observation);
        }
    }

    public record Bird(String id, String name, long start, long end, int observations) {}

    public record Bounds(double west, double south, double east, double north) {}

    public record Catalogue(long start, long end, long maxGapMillis, int observations, Bounds bounds, List<Bird> birds) {}
}
