package com.learnflow.backend.srs.dto.request;

import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.domain.Rating;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * One answer. Multiple-choice questions send {@code correct} and the server derives the rating
 * (D22); self-graded questions ({@link QuestionType#isSelfGraded()}) send {@code rating}.
 */
public record ReviewRequest(
        @NotNull QuestionType questionType,
        Boolean correct,
        Rating rating,
        @PositiveOrZero Integer responseMs) {}
