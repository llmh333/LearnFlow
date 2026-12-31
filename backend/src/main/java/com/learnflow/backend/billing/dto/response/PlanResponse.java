package com.learnflow.backend.billing.dto.response;

import java.time.Instant;

/**
 * The learner's plan.
 *
 * @param limited whether plans apply to this account yet
 * @param proUntil end of the paid period; null without one
 */
public record PlanResponse(boolean limited, Instant proUntil) {}
