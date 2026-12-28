package com.learnflow.backend.ai.dto.response;

/** AI calls made on the user's current local day, and how many that day allows. */
public record AiUsageResponse(long used, int limit) {}
