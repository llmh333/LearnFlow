package com.learnflow.backend.ai.domain;

/** One kind of call to the AI provider, for cost tracking. */
public enum AiOperation {
    GRAMMAR_EXPLAIN,
    EXAMPLES,
    SENTENCE_CORRECTION,
    /** No longer called (D117); kept for the rows already stored. */
    MISTAKE_ANALYSIS,
    CONVERSATION,
    CONVERSATION_SUMMARY
}
