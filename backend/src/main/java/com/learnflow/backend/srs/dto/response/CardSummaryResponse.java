package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.CardTarget;

/** One of the user's cards without its content, for progress counts. */
public record CardSummaryResponse(CardTarget target, CardState state, double intervalDays) {}
