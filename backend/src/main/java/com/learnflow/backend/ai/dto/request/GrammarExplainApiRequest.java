package com.learnflow.backend.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * {@code grammarKey} and {@code mistakeId} (D66) are optional: the grammar point or the learner's
 * own mistake the question is about.
 */
public record GrammarExplainApiRequest(
        @NotBlank @Size(max = 10) String languageCode,
        @NotBlank @Size(max = 500) String question,
        @Size(max = 100) String grammarKey,
        Long mistakeId) {}
