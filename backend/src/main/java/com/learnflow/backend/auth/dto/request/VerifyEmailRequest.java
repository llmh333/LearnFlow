package com.learnflow.backend.auth.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record VerifyEmailRequest(
        @NotNull @Pattern(regexp = "\\d{6}", message = "must be 6 digits") String code) {}
