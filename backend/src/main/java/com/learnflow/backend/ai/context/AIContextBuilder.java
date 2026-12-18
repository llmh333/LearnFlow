package com.learnflow.backend.ai.context;

import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.LearningService.Position;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.srs.SrsService;
import org.springframework.stereotype.Component;

/**
 * Builds a small, bounded {@link LearnerContext} for AI prompts (D65). Reads learner data only
 * through other modules' public services, never a repository.
 */
@Component
public class AIContextBuilder {

    static final int MAX_WORDS = 40;
    static final int MAX_GRAMMAR = 15;
    static final int MAX_MISTAKES = 5;

    private final LearningService learningService;
    private final SrsService srsService;
    private final MistakeService mistakeService;

    public AIContextBuilder(
            LearningService learningService, SrsService srsService, MistakeService mistakeService) {
        this.learningService = learningService;
        this.srsService = srsService;
        this.mistakeService = mistakeService;
    }

    // shortcut: grammar cards are not filtered by language (only ja is enabled); filter once a
    // second language gets grammar content.
    public LearnerContext build(Long userId, String languageCode) {
        Position position = learningService.position(userId, languageCode);
        return new LearnerContext(
                languageCode,
                position.level() != null ? position.level() : beginnerLevelFor(languageCode),
                position.unitTitle(),
                srsService.recentWords(userId, MAX_WORDS).stream()
                        .filter(w -> w.language().equals(languageCode))
                        .toList(),
                srsService.learnedGrammar(userId, MAX_GRAMMAR),
                mistakeService.list(userId, false, 0, MAX_MISTAKES).content());
    }

    private String beginnerLevelFor(String languageCode) {
        return switch (languageCode == null ? "" : languageCode) {
            case "en" -> "A1";
            case "zh" -> "HSK 1";
            case "ja" -> "N5";
            default -> "beginner";
        };
    }
}
