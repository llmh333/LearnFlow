package com.learnflow.backend.ai.provider;

/** {@code context}: rendered learner context plus the grammar point or mistake asked about. */
public record GrammarExplainRequest(
        String languageCode, String question, String currentLevel, String context) {}
