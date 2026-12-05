package com.learnflow.backend.learning.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Score of the unit's placement test, 0–100. */
public record TestOutRequest(@NotNull @Min(0) @Max(100) Integer score) {}
