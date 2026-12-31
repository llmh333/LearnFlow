package com.learnflow.backend.exam;

import com.learnflow.backend.exam.engine.ExamPaper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

/** The papers in {@code resources/exam}, read once at start-up (D127). */
@Component
public class ExamCatalog {

    private final Map<String, ExamPaper> papers;

    public ExamCatalog() throws IOException {
        Resource[] files =
                new PathMatchingResourcePatternResolver().getResources("classpath:exam/*.yaml");
        papers =
                Stream.of(files)
                        .map(ExamCatalog::read)
                        .collect(Collectors.toUnmodifiableMap(ExamPaper::key, p -> p));
    }

    private static ExamPaper read(Resource file) {
        try {
            return ExamPaper.parse(file.getContentAsString(StandardCharsets.UTF_8));
        } catch (IOException | RuntimeException e) {
            throw new IllegalStateException("Cannot read exam " + file.getFilename(), e);
        }
    }

    public List<ExamPaper> all() {
        return papers.values().stream().sorted((a, b) -> a.key().compareTo(b.key())).toList();
    }

    /** Null for an unknown key. */
    public ExamPaper find(String key) {
        return papers.get(key);
    }
}
