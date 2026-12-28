package com.learnflow.backend.push.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UnsubscribePushRequest(@NotBlank @Size(max = 1000) String endpoint) {}
