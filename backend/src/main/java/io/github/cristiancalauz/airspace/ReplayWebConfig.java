package io.github.cristiancalauz.airspace;

import jakarta.annotation.PreDestroy;
import java.time.Duration;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.task.support.TaskExecutorAdapter;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.servlet.config.annotation.AsyncSupportConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@EnableScheduling
class ReplayWebConfig implements WebMvcConfigurer {
    private static final int QUEUE_CAPACITY = 512;
    private final String writer;
    private final ExecutorService workers;
    private final AtomicInteger activeTasks = new AtomicInteger();

    ReplayWebConfig(@Value("${bird.replay.writer:virtual}") String writer,
            @Value("${bird.replay.platform-threads:32}") int platformThreads) {
        this.writer = writer;
        workers = switch (writer) {
            case "virtual" -> Executors.newThreadPerTaskExecutor(Thread.ofVirtual().name("replay-writer-", 0).factory());
            case "platform" -> new ThreadPoolExecutor(platformThreads, platformThreads, 0, TimeUnit.SECONDS,
                    new ArrayBlockingQueue<>(QUEUE_CAPACITY), Thread.ofPlatform().name("replay-writer-", 0).factory());
            default -> throw new IllegalArgumentException("bird.replay.writer must be virtual or platform");
        };
    }

    @Override
    public void configureAsyncSupport(AsyncSupportConfigurer configurer) {
        var executor = new TaskExecutorAdapter(workers);
        executor.setTaskDecorator(task -> () -> {
            activeTasks.incrementAndGet();
            try {
                task.run();
            } finally {
                activeTasks.decrementAndGet();
            }
        });
        configurer.setTaskExecutor(executor);
        configurer.setDefaultTimeout(Duration.ofMinutes(3).toMillis());
    }

    WriterPool writerPool() {
        if (workers instanceof ThreadPoolExecutor platform) {
            return new WriterPool(writer, activeTasks.get(), platform.getQueue().size(), platform.getMaximumPoolSize(), QUEUE_CAPACITY);
        }
        return new WriterPool(writer, activeTasks.get(), 0, null, null);
    }

    @PreDestroy
    void shutdown() {
        workers.shutdownNow();
    }

    public record WriterPool(String writer, int activeTasks, int queuedTasks, Integer workerLimit, Integer queueLimit) {}
}
