package com.learnflow.backend.ai.provider;

/**
 * {@code category} (one of {@link AIPrompts#MISTAKE_CATEGORIES}) and {@code topic} mean nothing
 * when the sentence was already correct.
 */
public record SentenceCorrection(
        String corrected, String explanation, String category, String topic) {}
