package io.github.cristiancalauz.airspace;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
final class ReplaySessions {
    private static final int MAX_SESSIONS = 512;
    private static final long IDLE_NANOS = Duration.ofMinutes(2).toNanos();

    private final ConcurrentHashMap<UUID, ReplaySession> sessions = new ConcurrentHashMap<>();

    synchronized Optional<ReplaySession> create(MigrationArchive archive, MigrationArchive.Bird bird, Long initialTime,
            WindArchive wind, double speed) {
        if (sessions.size() >= MAX_SESSIONS) {
            reapIdleSessions();
            if (sessions.size() >= MAX_SESSIONS) return Optional.empty();
        }
        var session = new ReplaySession(archive, bird, initialTime, System::nanoTime, wind, speed);
        sessions.put(session.id(), session);
        return Optional.of(session);
    }

    Optional<ReplaySession> find(UUID id) {
        var session = sessions.get(id);
        if (session != null && session.expire(IDLE_NANOS)) {
            sessions.remove(id, session);
            return Optional.empty();
        }
        return Optional.ofNullable(session);
    }

    void delete(UUID id) {
        var session = sessions.remove(id);
        if (session != null) session.close();
    }

    @Scheduled(fixedDelay = 30_000)
    void reapIdleSessions() {
        sessions.values().removeIf(session -> session.expire(IDLE_NANOS));
    }
}
