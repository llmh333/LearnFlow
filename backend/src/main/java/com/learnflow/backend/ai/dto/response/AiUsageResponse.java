package com.learnflow.backend.ai.dto.response;

import java.time.Instant;

/**
 * AI requests used and allowed: per local day, or per 7 days once plans apply to the user (D99).
 *
 * @param resetsAt end of the running 7 days; null when daily, or before the first request
 */
public record AiUsageResponse(long used, int limit, boolean weekly, Instant resetsAt) {}
