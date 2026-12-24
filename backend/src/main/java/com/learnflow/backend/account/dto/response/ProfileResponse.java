package com.learnflow.backend.account.dto.response;

import com.learnflow.backend.account.domain.LearningGoal;
import com.learnflow.backend.account.domain.UserProfile;
import java.time.Instant;

public record ProfileResponse(
        String timezone,
        LearningGoal goal,
        int dailyMinutes,
        int dailyNewItems,
        Instant onboardedAt,
        /** Code of the language every learning page is scoped to (D70). */
        String studyLanguage,
        boolean reminderEnabled,
        int reminderHour) {

    public static ProfileResponse from(UserProfile p) {
        return new ProfileResponse(
                p.getTimezone(),
                p.getGoal(),
                p.getDailyMinutes(),
                p.getDailyNewItems(),
                p.getOnboardedAt(),
                p.getStudyLanguage().getCode(),
                p.isReminderEnabled(),
                p.getReminderHour());
    }
}
