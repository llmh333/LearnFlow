package com.learnflow.backend.account.dto.request;

import com.learnflow.backend.account.domain.LearningGoal;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/** Partial update: a null field is left unchanged. */
public record UpdateProfileRequest(
        @Size(max = 64) String timezone,
        LearningGoal goal,
        Integer dailyMinutes,
        @Min(0) @Max(50) Integer dailyNewItems,
        /** Code of an enabled language to study from now on (D70), e.g. {@code en}. */
        @Size(max = 10) String studyLanguage,
        /** Turn the daily study reminder email on or off (R7). */
        Boolean reminderEnabled,
        /** Local hour the reminder is sent, 0–23. */
        @Min(0) @Max(23) Integer reminderHour) {}
