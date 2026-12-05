package com.learnflow.backend.learning.engine;

import java.util.ArrayList;
import java.util.List;

/**
 * Builds today's steps from the current state (D31); nothing is stored, so stopping and coming back
 * later shows the same plan with finished steps ticked. Pure.
 *
 * <ol>
 *   <li>Reviews: the due cards, at most {@code dailyMinutes × }{@value #CARDS_PER_MINUTE}.
 *   <li>Lessons: one a day, two when the goal is {@value #TWO_LESSONS_FROM_MINUTES}+ minutes and
 *       nothing is due; lessons finished today are listed as done. No new lesson once the daily
 *       new-item limit is reached.
 * </ol>
 */
public final class TodayPlanner {

    public static final int CARDS_PER_MINUTE = 3;
    public static final int TWO_LESSONS_FROM_MINUTES = 15;

    private TodayPlanner() {}

    public enum StepKind {
        REVIEW,
        LESSON
    }

    /**
     * @param lessonKey null for a review step
     * @param cardCount cards to review (review step), 0 otherwise
     */
    public record Step(
            StepKind kind, String title, String lessonKey, int cardCount, boolean done) {}

    /** A lesson already finished today. */
    public record DoneLesson(String key, String title) {}

    /** The next open lesson of the current course, if any. */
    public record NextLesson(String key, String title) {}

    public record Input(
            int dailyMinutes,
            long dueCards,
            long reviewsDoneToday,
            List<DoneLesson> lessonsDoneToday,
            NextLesson nextLesson,
            boolean newItemLimitReached) {}

    public static List<Step> plan(Input in) {
        List<Step> steps = new ArrayList<>();
        long cap = (long) in.dailyMinutes() * CARDS_PER_MINUTE;
        if (in.dueCards() > 0) {
            steps.add(
                    new Step(
                            StepKind.REVIEW,
                            "Review",
                            null,
                            (int) Math.min(in.dueCards(), cap),
                            false));
        } else if (in.reviewsDoneToday() > 0) {
            steps.add(new Step(StepKind.REVIEW, "Review", null, (int) in.reviewsDoneToday(), true));
        }
        for (DoneLesson done : in.lessonsDoneToday()) {
            steps.add(new Step(StepKind.LESSON, done.title(), done.key(), 0, true));
        }
        int lessonGoal =
                in.dailyMinutes() >= TWO_LESSONS_FROM_MINUTES && in.dueCards() == 0 ? 2 : 1;
        if (in.nextLesson() != null
                && !in.newItemLimitReached()
                && in.lessonsDoneToday().size() < lessonGoal) {
            steps.add(
                    new Step(
                            StepKind.LESSON,
                            in.nextLesson().title(),
                            in.nextLesson().key(),
                            0,
                            false));
        }
        return steps;
    }
}
