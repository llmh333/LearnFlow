package com.learnflow.backend.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * {@code scenario} and {@code unitKey} are only used when starting a new conversation; ignored when
 * continuing one. {@code unitKey} is required for the {@code UNIT} scenario (D67).
 */
public record ConversationMessageRequest(
        @NotBlank String languageCode,
        String scenario,
        @Size(max = 100) String unitKey,
        @NotBlank String message) {}
