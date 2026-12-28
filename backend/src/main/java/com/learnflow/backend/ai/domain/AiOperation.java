package com.learnflow.backend.ai.domain;

/** One kind of call to the AI provider, for cost tracking. */
public enum AiOperation {
    GRAMMAR_EXPLAIN,
    EXAMPLES,
    SENTENCE_CORRECTION,
    MISTAKE_ANALYSIS,
    CONVERSATION,
    CONVERSATION_SUMMARY
}
