package io.github.cristiancalauz.airspace;

import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.core.io.ClassPathResource;

@SpringBootApplication
public class BirdAirspaceApplication {
    private static final Logger log = LoggerFactory.getLogger(BirdAirspaceApplication.class);

    public static void main(String[] args) {
        SpringApplication.run(BirdAirspaceApplication.class, args);
    }

    @Bean
    MigrationLibrary migrationLibrary() throws ExecutionException, InterruptedException {
        var sources = List.of(
                new Source(MigrationLibrary.DEFAULT_COHORT, "Original four", "data/storks-2018.csv"),
                new Source("more", "Four more storks", "data/storks-2018-more.csv"),
                new Source("northern-spain", "Northern Spain", "data/storks-2018-northern-spain.csv"),
                new Source("iberia", "Iberia and beyond", "data/storks-2018-iberia.csv"));
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var imports = sources.stream().map(source -> executor.submit(() -> read(source))).toList();
            var datasets = new ArrayList<MigrationLibrary.Dataset>(imports.size());
            for (var task : imports) {
                datasets.add(task.get());
            }
            return new MigrationLibrary(datasets);
        }
    }

    @Bean
    WindArchive windArchive() throws IOException {
        var file = new ClassPathResource("data/wind-2018.csv");
        try (var reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            return WindArchive.read(reader);
        }
    }

    private MigrationLibrary.Dataset read(Source source) throws IOException {
        var file = new ClassPathResource(source.resource());
        try (var reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            var result = TrackImporter.read(reader);
            log.info("{}: imported {} GPS observations across {} birds ({} invalid rows, {} duplicate timestamps)",
                    source.label(), result.archive().catalogue().observations(), result.archive().catalogue().birds().size(),
                    result.invalidRows(), result.duplicateRows());
            return new MigrationLibrary.Dataset(source.id(), source.label(), result.archive());
        }
    }

    private record Source(String id, String label, String resource) {}
}
