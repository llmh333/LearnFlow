package com.learnflow.backend.ai.provider;

import java.util.List;

/** {@code grammarKeys}: grammar points the learner knows, the only keys a mistake may name. */
public record ConversationSummaryRequest(
        String languageCode, List<ConversationTurn> history, List<String> grammarKeys) {}
