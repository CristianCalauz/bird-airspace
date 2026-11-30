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
    private static final MigrationLibrary.Species WHITE_STORK = new MigrationLibrary.Species(
            "white-stork", "White stork", "storks", "Ciconia ciconia");
    private static final MigrationLibrary.Species OSPREY = new MigrationLibrary.Species(
            "osprey", "Osprey", "ospreys", "Pandion haliaetus");
    private static final MigrationLibrary.Species COMMON_CRANE = new MigrationLibrary.Species(
            "common-crane", "Common crane", "cranes", "Grus grus");
    private static final MigrationLibrary.Season AUTUMN_2018 = new MigrationLibrary.Season(
            MigrationLibrary.DEFAULT_SEASON, "Autumn 2018", "The autumn migration",
            "Follow GPS-tagged white storks from southern Germany towards North Africa.", true, WHITE_STORK, "western-flyway", null);
    private static final MigrationLibrary.Season SPRING_2016 = new MigrationLibrary.Season(
            "spring-2016", "Spring 2016", "The spring migration",
            "Follow GPS-tagged white storks from Africa to Germany along the eastern flyway.", true, WHITE_STORK, "eastern-flyway", null);
    private static final MigrationLibrary.Season OSPREY_AUTUMN_2011 = new MigrationLibrary.Season(
            "osprey-autumn-2011", "Autumn 2011", "The osprey migration",
            "Follow four GPS-tagged ospreys from northern Germany to West Africa.", true, OSPREY, "west-africa", "unspecified");
    private static final MigrationLibrary.Season CRANE_AUTUMN_2016 = new MigrationLibrary.Season(
            "crane-autumn-2016", "Autumn 2016", "The common crane migration",
            "Follow three GPS-tagged cranes from Lithuania through western Europe.", true, COMMON_CRANE, "baltic-flyway", "mean-sea-level");

    public static void main(String[] args) {
        SpringApplication.run(BirdAirspaceApplication.class, args);
    }

    @Bean
    MigrationLibrary migrationLibrary() throws ExecutionException, InterruptedException {
        var sources = List.of(
                new Source(MigrationLibrary.DEFAULT_COHORT, "Original four", AUTUMN_2018, "data/storks-2018.csv"),
                new Source("more", "Four more storks", AUTUMN_2018, "data/storks-2018-more.csv"),
                new Source("northern-spain", "Northern Spain", AUTUMN_2018, "data/storks-2018-northern-spain.csv"),
                new Source("iberia", "Iberia and beyond", AUTUMN_2018, "data/storks-2018-iberia.csv"),
                new Source("eastern-2016", "Eastern flyway", SPRING_2016, "data/storks-2016-east.csv"),
                new Source("osprey-2011", "Germany to West Africa", OSPREY_AUTUMN_2011, "data/ospreys-2011.csv"),
                new Source("crane-2016", "Lithuania to western Europe", CRANE_AUTUMN_2016, "data/cranes-2016.csv"));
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
        var spring = new ClassPathResource("data/wind-2016.csv");
        var autumn = new ClassPathResource("data/wind-2018.csv");
        var cranes = new ClassPathResource("data/wind-2016-cranes.csv");
        var ospreys = new ClassPathResource("data/wind-2011-ospreys.csv");
        try (var springReader = new InputStreamReader(spring.getInputStream(), StandardCharsets.UTF_8);
                var autumnReader = new InputStreamReader(autumn.getInputStream(), StandardCharsets.UTF_8);
                var craneReader = new InputStreamReader(cranes.getInputStream(), StandardCharsets.UTF_8);
                var ospreyReader = new InputStreamReader(ospreys.getInputStream(), StandardCharsets.UTF_8)) {
            return WindArchive.read(springReader, autumnReader, craneReader, ospreyReader);
        }
    }

    private MigrationLibrary.Dataset read(Source source) throws IOException {
        var file = new ClassPathResource(source.resource());
        try (var reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            var result = TrackImporter.read(reader);
            log.info("{}: imported {} GPS observations across {} birds ({} invalid rows, {} duplicate timestamps)",
                    source.label(), result.archive().catalogue().observations(), result.archive().catalogue().birds().size(),
                    result.invalidRows(), result.duplicateRows());
            return new MigrationLibrary.Dataset(source.id(), source.label(), source.season(), result.archive());
        }
    }

    private record Source(String id, String label, MigrationLibrary.Season season, String resource) {}
}
