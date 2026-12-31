package com.learnflow.backend.admin.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * @param amountVnd what was paid for all the months; 0 for a gift
 * @param reference the bank transfer, or any note that was not used before
 */
public record GrantProRequest(
        @NotNull @Min(1) @Max(12) Integer months,
        @NotNull @Min(0) @Max(100_000_000) Integer amountVnd,
        @NotBlank @Size(max = 100) String reference) {}
