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
    private static final MigrationLibrary.Season KOSOVA_AUTUMN_2017 = new MigrationLibrary.Season(
            "kosova-autumn-2017", "Autumn 2017", "From Kosovo to Tanzania",
            "Follow Ana and Paqe south along the eastern flyway, from their first July fixes through winter in East Africa.",
            true, WHITE_STORK, "kosovo-flyway", null);
    private static final MigrationLibrary.Season OSPREY_AUTUMN_2011 = new MigrationLibrary.Season(
            "osprey-autumn-2011", "Autumn 2011", "The osprey migration",
            "Follow four GPS-tagged ospreys from northern Germany to West Africa.", true, OSPREY, "west-africa", "unspecified");
    private static final MigrationLibrary.Season OSPREY_AUTUMN_2008 = new MigrationLibrary.Season(
            "osprey-autumn-2008", "Autumn 2008", "Five ospreys across the Sahara",
            "Follow five GPS-tagged ospreys from northern Germany to West and Central Africa.",
            true, OSPREY, "west-central-africa", "unspecified");
    private static final MigrationLibrary.Season OSPREY_AUTUMN_2009 = new MigrationLibrary.Season(
            "osprey-autumn-2009", "Autumn 2009", "Six ospreys cross the Sahara",
            "Compare six GPS-tagged ospreys on their autumn journeys from Europe to West and Central Africa.",
            true, OSPREY, "west-central-africa", "unspecified");
    private static final MigrationLibrary.Season CRANE_AUTUMN_2016 = new MigrationLibrary.Season(
            "crane-autumn-2016", "Autumn 2016", "The common crane migration",
            "Follow three GPS-tagged cranes from Lithuania through western Europe.", true, COMMON_CRANE, "baltic-flyway", "mean-sea-level");
    private static final MigrationLibrary.Season CRANE_SPRING_2017 = new MigrationLibrary.Season(
            "crane-spring-2017", "Spring 2017", "The cranes return north",
            "Follow two GPS-tagged cranes from Spain back to Lithuania.", true, COMMON_CRANE, "baltic-flyway", "mean-sea-level");

    public static void main(String[] args) {
        SpringApplication.run(BirdAirspaceApplication.class, args);
    }

    @Bean
    ArchiveImports archiveImports() throws ExecutionException, InterruptedException {
        var sources = List.of(
                new Source(MigrationLibrary.DEFAULT_COHORT, "Original four", AUTUMN_2018, "data/storks-2018.csv"),
                new Source("more", "Four more storks", AUTUMN_2018, "data/storks-2018-more.csv"),
                new Source("northern-spain", "Northern Spain", AUTUMN_2018, "data/storks-2018-northern-spain.csv"),
                new Source("iberia", "Iberia and beyond", AUTUMN_2018, "data/storks-2018-iberia.csv"),
                new Source("eastern-2016", "Eastern flyway", SPRING_2016, "data/storks-2016-east.csv"),
                new Source("kosova-2017", "Kosovo to Tanzania", KOSOVA_AUTUMN_2017, "data/storks-2017-kosova.csv"),
                new Source("osprey-2011", "Germany to West Africa", OSPREY_AUTUMN_2011, "data/ospreys-2011.csv"),
                new Source("osprey-2008", "Germany to West and Central Africa", OSPREY_AUTUMN_2008, "data/ospreys-2008.csv"),
                new Source("osprey-2009", "Europe to West and Central Africa", OSPREY_AUTUMN_2009, "data/ospreys-2009.csv"),
                new Source("crane-2016", "Lithuania to western Europe", CRANE_AUTUMN_2016, "data/cranes-2016.csv"),
                new Source("crane-spring-2017", "Spain to Lithuania", CRANE_SPRING_2017, "data/cranes-spring-2017.csv"));
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            long submittedAt = System.nanoTime();
            var imports = sources.stream().map(source -> executor.submit(() -> read(source, submittedAt))).toList();
            var loaded = new ArrayList<LoadedArchive>(imports.size());
            for (var task : imports) {
                loaded.add(task.get());
            }
            double elapsedMs = millisSince(submittedAt);
            return new ArchiveImports(loaded.stream().map(LoadedArchive::dataset).toList(),
                    new ArchiveImports.Report(elapsedMs, loaded.stream().map(LoadedArchive::task).toList()));
        }
    }

    @Bean
    MigrationLibrary migrationLibrary(ArchiveImports imports) {
        return new MigrationLibrary(imports.datasets());
    }

    @Bean
    WindArchive windArchive() throws IOException {
        var spring = new ClassPathResource("data/wind-2016.csv");
        var autumn = new ClassPathResource("data/wind-2018.csv");
        var kosova = new ClassPathResource("data/wind-2017-kosova.csv");
        var cranes = new ClassPathResource("data/wind-2016-cranes.csv");
        var springCranes = new ClassPathResource("data/wind-2017-cranes.csv");
        var ospreys = new ClassPathResource("data/wind-2011-ospreys.csv");
        var ospreys2008 = new ClassPathResource("data/wind-2008-ospreys.csv");
        var ospreys2009 = new ClassPathResource("data/wind-2009-ospreys.csv");
        try (var springReader = new InputStreamReader(spring.getInputStream(), StandardCharsets.UTF_8);
                var autumnReader = new InputStreamReader(autumn.getInputStream(), StandardCharsets.UTF_8);
                var kosovaReader = new InputStreamReader(kosova.getInputStream(), StandardCharsets.UTF_8);
                var craneReader = new InputStreamReader(cranes.getInputStream(), StandardCharsets.UTF_8);
                var springCraneReader = new InputStreamReader(springCranes.getInputStream(), StandardCharsets.UTF_8);
                var ospreyReader = new InputStreamReader(ospreys.getInputStream(), StandardCharsets.UTF_8);
                var osprey2008Reader = new InputStreamReader(ospreys2008.getInputStream(), StandardCharsets.UTF_8);
                var osprey2009Reader = new InputStreamReader(ospreys2009.getInputStream(), StandardCharsets.UTF_8)) {
            return WindArchive.read(springReader, autumnReader, kosovaReader, craneReader, springCraneReader,
                    ospreyReader, osprey2008Reader, osprey2009Reader);
        }
    }

    private LoadedArchive read(Source source, long submittedAt) throws IOException {
        double startedMs = millisSince(submittedAt);
        var file = new ClassPathResource(source.resource());
        TrackImporter.ImportResult result;
        try (var reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            result = TrackImporter.read(reader);
        }
        double finishedMs = millisSince(submittedAt);
        var catalogue = result.archive().catalogue();
        log.info("{}: imported {} GPS observations across {} birds ({} invalid rows, {} duplicate timestamps)",
                source.label(), catalogue.observations(), catalogue.birds().size(), result.invalidRows(), result.duplicateRows());
        return new LoadedArchive(new MigrationLibrary.Dataset(source.id(), source.label(), source.season(), result.archive()),
                new ArchiveImports.Task(source.id(), source.label(), startedMs, finishedMs, Thread.currentThread().isVirtual(),
                        catalogue.observations(), catalogue.birds().size(), result.invalidRows(), result.duplicateRows()));
    }

    private static double millisSince(long startedAt) {
        return (System.nanoTime() - startedAt) / 1_000_000.0;
    }

    private record Source(String id, String label, MigrationLibrary.Season season, String resource) {}
    private record LoadedArchive(MigrationLibrary.Dataset dataset, ArchiveImports.Task task) {}
}
