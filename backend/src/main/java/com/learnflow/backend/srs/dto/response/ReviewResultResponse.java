package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.Rating;
import java.time.Instant;

/** The card's schedule after an answer. */
public record ReviewResultResponse(
        Long cardId, Rating rating, CardState state, double intervalDays, Instant dueAt) {}
