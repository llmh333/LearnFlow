package com.learnflow.backend.learning.dto.response;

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
        boolean allDone) {

    /** A review step ({@code lessonKey} null) or a lesson step. */
    public record StepResponse(
            StepKind kind, String title, String lessonKey, int cardCount, boolean done) {}
}
