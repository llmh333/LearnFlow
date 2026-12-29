package com.learnflow.backend.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * {@code scenario} and {@code unitKey} are only used when starting a new conversation; ignored when
 * continuing one. {@code unitKey} is required for the {@code UNIT} scenario (D67).
 */
public record ConversationMessageRequest(
        @NotBlank @Size(max = 10) String languageCode,
        @Size(max = 100) String scenario,
        @Size(max = 100) String unitKey,
        @NotBlank @Size(max = ConversationMessageRequest.MAX_MESSAGE) String message) {

    public static final int MAX_MESSAGE = 300;
}
