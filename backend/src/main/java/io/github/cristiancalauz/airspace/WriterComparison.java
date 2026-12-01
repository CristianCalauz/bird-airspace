package io.github.cristiancalauz.airspace;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CyclicBarrier;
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
    static final int BIRD_COUNT = 3;
    private static final long BUDGET_NANOS = Duration.ofSeconds(5).toNanos();
    private final AtomicBoolean running = new AtomicBoolean();

    Optional<Report> run(MigrationArchive archive, int platformWorkers)
            throws InterruptedException, ExecutionException, TimeoutException {
        if (!running.compareAndSet(false, true)) return Optional.empty();

        try (var virtual = Executors.newVirtualThreadPerTaskExecutor();
                var platform = Executors.newFixedThreadPool(platformWorkers,
                        Thread.ofPlatform().name("comparison-platform-", 0).factory())) {
            try {
                long deadline = System.nanoTime() + BUDGET_NANOS;
                var virtualReady = virtual.submit(() -> {});
                // Require every platform worker to reach the barrier before measuring replay tasks.
                var ready = new CyclicBarrier(platformWorkers);
                var platformReady = new ArrayList<Future<Integer>>(platformWorkers);
                for (int worker = 0; worker < platformWorkers; worker++) {
                    platformReady.add(platform.submit(() -> ready.await()));
                }
                await(virtualReady, deadline);
                for (var worker : platformReady) await(worker, deadline);
                var birds = archive.catalogue().birds().stream().limit(BIRD_COUNT).toList();
                long submittedAt = System.nanoTime();
                var virtualTasks = submit(archive, birds, virtual, submittedAt);
                var platformTasks = submit(archive, birds, platform, submittedAt);
                return Optional.of(new Report(FRAME_COUNT, platformWorkers,
                        collect(virtualTasks, deadline), collect(platformTasks, deadline)));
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
        double startedMs = millisSince(submittedAt);
        var replay = new ReplaySession(archive, bird, bird.start(), System::nanoTime);
        var thread = Thread.currentThread();
        replay.attach(thread);
        try {
            replay.apply(new ReplaySession.Command("play", null, null));
            var frames = new ArrayList<FrameTiming>(FRAME_COUNT);
            long revision = -1;
            for (int index = 0; index < FRAME_COUNT; index++) {
                var frame = replay.frame(replay.next(thread, revision));
                frames.add(new FrameTiming(millisSince(submittedAt), frame.time()));
                revision = frame.revision();
            }
            return new Task(bird.name(), thread.isVirtual(), startedMs, millisSince(submittedAt),
                    frames.getFirst().replayTime(), frames.getLast().replayTime(), thread.threadId(), List.copyOf(frames));
        } finally {
            replay.detach(thread);
        }
    }

    private static double millisSince(long origin) {
        return (System.nanoTime() - origin) / 1_000_000.0;
    }

    public record Report(int framesPerBird, int platformWorkers, List<Task> virtual, List<Task> platform) {}

    public record Task(String bird, boolean virtual, double startedMs, double finishedMs, long firstTime, long lastTime,
            long threadId, List<FrameTiming> frames) {}

    public record FrameTiming(double elapsedMs, long replayTime) {}
}
