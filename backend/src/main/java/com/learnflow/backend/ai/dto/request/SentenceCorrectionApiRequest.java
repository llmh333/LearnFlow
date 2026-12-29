package com.learnflow.backend.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SentenceCorrectionApiRequest(
        @NotBlank @Size(max = 10) String languageCode, @NotBlank @Size(max = 500) String text) {}
