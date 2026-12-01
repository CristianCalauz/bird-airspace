package io.github.cristiancalauz.airspace;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.stereotype.Component;

@Component
final class WriterComparison {
    private static final int FRAME_COUNT = 5;
    private static final int BIRD_COUNT = 3;
    private static final long BUDGET_NANOS = Duration.ofSeconds(5).toNanos();
    private final AtomicBoolean running = new AtomicBoolean();

    Optional<Report> run(MigrationArchive archive) throws InterruptedException, ExecutionException, TimeoutException {
        if (!running.compareAndSet(false, true)) return Optional.empty();

        try (var virtual = Executors.newVirtualThreadPerTaskExecutor();
                var platform = Executors.newSingleThreadExecutor(Thread.ofPlatform().name("comparison-platform").factory())) {
            try {
                long deadline = System.nanoTime() + BUDGET_NANOS;
                var virtualReady = virtual.submit(() -> {});
                var platformReady = platform.submit(() -> {});
                await(virtualReady, deadline);
                await(platformReady, deadline);
                var birds = archive.catalogue().birds().stream().limit(BIRD_COUNT).toList();
                long submittedAt = System.nanoTime();
                var virtualTasks = submit(archive, birds, virtual, submittedAt);
                var platformTasks = submit(archive, birds, platform, submittedAt);
                return Optional.of(new Report(FRAME_COUNT, collect(virtualTasks, deadline), collect(platformTasks, deadline)));
            } finally {
                virtual.shutdownNow();
                platform.shutdownNow();
            }
        } finally {
            running.set(false);
        }
    }

    private static List<Future<Task>> submit(MigrationArchive archive, List<MigrationArchive.Bird> birds,
            ExecutorService executor, long submittedAt) {
        var tasks = new ArrayList<Future<Task>>(birds.size());
        for (var bird : birds) {
            tasks.add(executor.submit(() -> sample(archive, bird, submittedAt)));
        }
        return tasks;
    }

    private static List<Task> collect(List<Future<Task>> tasks, long deadline)
            throws InterruptedException, ExecutionException, TimeoutException {
        var results = new ArrayList<Task>(tasks.size());
        for (var task : tasks) {
            results.add(await(task, deadline));
        }
        return results;
    }

    private static <T> T await(Future<T> task, long deadline) throws InterruptedException, ExecutionException, TimeoutException {
        return task.get(Math.max(0, deadline - System.nanoTime()), TimeUnit.NANOSECONDS);
    }

    private static Task sample(MigrationArchive archive, MigrationArchive.Bird bird, long submittedAt)
            throws InterruptedException {
        long startedAt = System.nanoTime();
        var replay = new ReplaySession(archive, bird, bird.start(), System::nanoTime);
        var thread = Thread.currentThread();
        replay.attach(thread);
        try {
            replay.apply(new ReplaySession.Command("play", null, null));
            var frame = replay.frame(replay.next(thread, -1));
            long firstTime = frame.time();
            for (int index = 1; index < FRAME_COUNT; index++) {
                frame = replay.frame(replay.next(thread, frame.revision()));
            }
            return new Task(bird.name(), thread.isVirtual(), (startedAt - submittedAt) / 1_000_000.0,
                    (System.nanoTime() - submittedAt) / 1_000_000.0, firstTime, frame.time());
        } finally {
            replay.detach(thread);
        }
    }

    public record Report(int framesPerBird, List<Task> virtual, List<Task> platform) {}

    public record Task(String bird, boolean virtual, double startedMs, double finishedMs, long firstTime, long lastTime) {}
}
