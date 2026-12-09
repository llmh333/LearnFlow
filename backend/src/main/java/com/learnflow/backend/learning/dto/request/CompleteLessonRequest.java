package com.learnflow.backend.learning.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Score of the lesson's practice, 0–100, and how long it took in seconds (optional, measured by the
 * client; the server keeps at most an hour, D29).
 */
public record CompleteLessonRequest(
        @NotNull @Min(0) @Max(100) Integer score, @Min(0) Integer durationSeconds) {}
