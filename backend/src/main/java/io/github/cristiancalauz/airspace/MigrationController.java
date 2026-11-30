package io.github.cristiancalauz.airspace;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class MigrationController {
    private final MigrationLibrary library;

    MigrationController(MigrationLibrary library) {
        this.library = library;
    }

    @GetMapping("/cohorts")
    List<MigrationLibrary.Cohort> cohorts() {
        return library.cohorts();
    }

    @GetMapping("/track-coverage")
    TrackCoverage.Grid trackCoverage() {
        return library.coverage();
    }

    @GetMapping("/season")
    MigrationArchive.Catalogue season(@RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).catalogue();
    }

    @GetMapping("/birds/{birdId}/track")
    List<MigrationArchive.Observation> track(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort,
            @RequestParam(required = false) Long from, @RequestParam(required = false) Long to) {
        var archive = archive(cohort);
        long start = from == null ? archive.catalogue().start() : from;
        long end = to == null ? archive.catalogue().end() : to;
        if (start > end) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must be at or before to");
        }
        return archive.observations(birdId, start, end)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    @GetMapping("/birds/{birdId}/journey")
    JourneyAnalysis.Profile journey(@PathVariable String birdId,
            @RequestParam(defaultValue = MigrationLibrary.DEFAULT_COHORT) String cohort) {
        return archive(cohort).journey(birdId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown bird"));
    }

    private MigrationArchive archive(String cohort) {
        return library.archive(cohort)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown cohort"));
    }
}
