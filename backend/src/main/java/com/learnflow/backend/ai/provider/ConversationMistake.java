package com.learnflow.backend.ai.provider;

/**
 * One notable mistake from an end-of-conversation summary. {@code grammarKey} is one of the keys
 * sent in {@link ConversationSummaryRequest#grammarKeys()}, or null (D67).
 */
public record ConversationMistake(
        String category,
        String topic,
        String original,
        String corrected,
        String explanation,
        String grammarKey) {

    /** The model sends "" (or nothing) when the mistake is about none of the given keys. */
    static String keyOrNull(Object value) {
        return value == null || value.toString().isBlank() ? null : value.toString().trim();
    }
}
