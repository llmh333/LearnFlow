package com.learnflow.backend.learning.engine;

import com.learnflow.backend.learning.domain.Skill;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds today's steps from the current state (D31); nothing is stored, so stopping and coming back
 * later shows the same plan with finished steps ticked. Pure.
 *
 * <ol>
 *   <li>Reviews: the due cards, at most {@code dailyMinutes × }{@value #CARDS_PER_MINUTE}, and the
 *       mistakes due today (D62); done once both are.
 *   <li>Lessons: one a day, two when the goal is {@value #TWO_LESSONS_FROM_MINUTES}+ minutes and
 *       nothing is due; lessons finished today are listed as done. No new lesson once the daily
 *       new-item limit is reached.
 *   <li>Practice (D52, D53): from a {@value #PRACTICE_FROM_MINUTES}-minute goal, once a done lesson
 *       (Kana included) has something to practise, a short session of the weakest open skill; after
 *       it is done today the step shows the skill that was practised, ticked.
 * </ol>
 */
public final class TodayPlanner {

    public static final int CARDS_PER_MINUTE = 3;
    public static final int TWO_LESSONS_FROM_MINUTES = 15;
    public static final int PRACTICE_FROM_MINUTES = 10;

    private TodayPlanner() {}

    public enum StepKind {
        REVIEW,
        LESSON,
        PRACTICE
    }

    /**
     * @param lessonKey null unless a lesson step
     * @param cardCount cards to review (review step), 0 otherwise
     * @param skill the skill to practise (practice step), null otherwise
     * @param mistakeCount mistakes due today (review step, D62), 0 otherwise
     */
    public record Step(
            StepKind kind,
            String title,
            String lessonKey,
            int cardCount,
            boolean done,
            Skill skill,
            int mistakeCount) {

        public Step(StepKind kind, String title, String lessonKey, int cardCount, boolean done) {
            this(kind, title, lessonKey, cardCount, done, null, 0);
        }

        public Step(
                StepKind kind,
                String title,
                String lessonKey,
                int cardCount,
                boolean done,
                Skill skill) {
            this(kind, title, lessonKey, cardCount, done, skill, 0);
        }
    }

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
            boolean newItemLimitReached,
            boolean canPractice,
            Skill weakestSkill,
            Skill practisedToday,
            long dueMistakes) {

        /** Without due mistakes. */
        public Input(
                int dailyMinutes,
                long dueCards,
                long reviewsDoneToday,
                List<DoneLesson> lessonsDoneToday,
                NextLesson nextLesson,
                boolean newItemLimitReached,
                boolean canPractice,
                Skill weakestSkill,
                Skill practisedToday) {
            this(
                    dailyMinutes,
                    dueCards,
                    reviewsDoneToday,
                    lessonsDoneToday,
                    nextLesson,
                    newItemLimitReached,
                    canPractice,
                    weakestSkill,
                    practisedToday,
                    0);
        }

        /** Without the practice step's inputs: no practice step. */
        public Input(
                int dailyMinutes,
                long dueCards,
                long reviewsDoneToday,
                List<DoneLesson> lessonsDoneToday,
                NextLesson nextLesson,
                boolean newItemLimitReached) {
            this(
                    dailyMinutes,
                    dueCards,
                    reviewsDoneToday,
                    lessonsDoneToday,
                    nextLesson,
                    newItemLimitReached,
                    false,
                    null,
                    null);
        }
    }

    public static List<Step> plan(Input in) {
        List<Step> steps = new ArrayList<>();
        long cap = (long) in.dailyMinutes() * CARDS_PER_MINUTE;
        if (in.dueCards() > 0 || in.dueMistakes() > 0) {
            steps.add(
                    new Step(
                            StepKind.REVIEW,
                            "Review",
                            null,
                            (int) Math.min(in.dueCards(), cap),
                            false,
                            null,
                            (int) in.dueMistakes()));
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
        if (in.practisedToday() != null) {
            steps.add(new Step(StepKind.PRACTICE, "Practice", null, 0, true, in.practisedToday()));
        } else if (in.canPractice()
                && in.dailyMinutes() >= PRACTICE_FROM_MINUTES
                && in.weakestSkill() != null) {
            steps.add(new Step(StepKind.PRACTICE, "Practice", null, 0, false, in.weakestSkill()));
        }
        return steps;
    }
}
