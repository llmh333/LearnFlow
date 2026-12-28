package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.engine.TodayPlanner.StepKind;
import java.time.LocalDate;
import java.util.List;

/**
 * Today's plan (D31) in the learner's timezone: goal and minutes so far, the streak, the course
 * being learned (null once every course is done) and the steps in order.
 */
public record TodayResponse(
        LocalDate date,
        int goalMinutes,
        int minutesToday,
        StreakResponse streak,
        String courseKey,
        String courseTitle,
        List<StepResponse> steps,
        boolean allDone,
        /** Days since the learner last studied (0 = today); null if they never did. */
        Integer daysAway) {

    /**
     * A review step ({@code cardCount} cards and {@code mistakeCount} mistakes due, D62), a lesson
     * step ({@code lessonKey} set) or a practice step ({@code skill} set, D52).
     */
    public record StepResponse(
            StepKind kind,
            String title,
            String lessonKey,
            int cardCount,
            boolean done,
            Skill skill,
            int mistakeCount) {}
}
