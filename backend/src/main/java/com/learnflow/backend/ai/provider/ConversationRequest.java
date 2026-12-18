package com.learnflow.backend.ai.provider;

import java.util.List;

/** {@code context}: rendered learner context, plus the unit for a unit conversation (D67). */
public record ConversationRequest(
        String languageCode,
        String scenario,
        String currentLevel,
        List<ConversationTurn> history,
        String userMessage,
        String context) {}
