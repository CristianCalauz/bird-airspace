package io.github.cristiancalauz.airspace;

import jakarta.annotation.PreDestroy;
import java.time.Duration;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.task.support.TaskExecutorAdapter;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.servlet.config.annotation.AsyncSupportConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@EnableScheduling
class ReplayWebConfig implements WebMvcConfigurer {
    private final ExecutorService workers;

    ReplayWebConfig(@Value("${bird.replay.writer:virtual}") String writer,
            @Value("${bird.replay.platform-threads:32}") int platformThreads) {
        workers = switch (writer) {
            case "virtual" -> Executors.newThreadPerTaskExecutor(Thread.ofVirtual().name("replay-writer-", 0).factory());
            case "platform" -> new ThreadPoolExecutor(platformThreads, platformThreads, 0, TimeUnit.SECONDS,
                    new ArrayBlockingQueue<>(512), Thread.ofPlatform().name("replay-writer-", 0).factory());
            default -> throw new IllegalArgumentException("bird.replay.writer must be virtual or platform");
        };
    }

    @Override
    public void configureAsyncSupport(AsyncSupportConfigurer configurer) {
        configurer.setTaskExecutor(new TaskExecutorAdapter(workers));
        configurer.setDefaultTimeout(Duration.ofMinutes(3).toMillis());
    }

    @PreDestroy
    void shutdown() {
        workers.shutdownNow();
    }
}
