package com.learnflow.backend.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ExampleGenerationApiRequest(
        @NotBlank @Size(max = 10) String languageCode, @NotBlank @Size(max = 50) String word) {}
