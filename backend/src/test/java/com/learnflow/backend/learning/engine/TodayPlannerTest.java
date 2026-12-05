package com.learnflow.backend.learning.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.learning.engine.TodayPlanner.DoneLesson;
import com.learnflow.backend.learning.engine.TodayPlanner.Input;
import com.learnflow.backend.learning.engine.TodayPlanner.NextLesson;
import com.learnflow.backend.learning.engine.TodayPlanner.Step;
import com.learnflow.backend.learning.engine.TodayPlanner.StepKind;
import java.util.List;
import org.junit.jupiter.api.Test;

class TodayPlannerTest {

    private static final NextLesson NEXT = new NextLesson("l2", "Lesson 2");

    @Test
    void nothingDue_planIsTheNextLesson() {
        List<Step> steps = TodayPlanner.plan(new Input(10, 0, 0, List.of(), NEXT, false));

        assertThat(steps).containsExactly(new Step(StepKind.LESSON, "Lesson 2", "l2", 0, false));
    }

    @Test
    void dueCards_comeFirstAndAreCappedByTheDailyGoal() {
        List<Step> steps = TodayPlanner.plan(new Input(10, 75, 0, List.of(), NEXT, false));

        assertThat(steps.getFirst())
                .isEqualTo(new Step(StepKind.REVIEW, "Review", null, 30, false));
        assertThat(steps.get(1).kind()).isEqualTo(StepKind.LESSON);
    }

    @Test
    void reviewsFinishedToday_showAsDone() {
        List<Step> steps = TodayPlanner.plan(new Input(10, 0, 12, List.of(), NEXT, false));

        assertThat(steps.getFirst()).isEqualTo(new Step(StepKind.REVIEW, "Review", null, 12, true));
    }

    @Test
    void lessonDoneToday_isTickedAndNoSecondLessonOnAShortGoal() {
        List<Step> steps =
                TodayPlanner.plan(
                        new Input(
                                10, 0, 0, List.of(new DoneLesson("l1", "Lesson 1")), NEXT, false));

        assertThat(steps).containsExactly(new Step(StepKind.LESSON, "Lesson 1", "l1", 0, true));
    }

    @Test
    void fifteenMinuteGoalWithNothingDue_offersASecondLesson() {
        List<Step> steps =
                TodayPlanner.plan(
                        new Input(
                                15, 0, 0, List.of(new DoneLesson("l1", "Lesson 1")), NEXT, false));

        assertThat(steps).extracting(Step::lessonKey).containsExactly("l1", "l2");
    }

    @Test
    void newItemLimitReached_offersNoNewLesson() {
        assertThat(TodayPlanner.plan(new Input(10, 5, 0, List.of(), NEXT, true)))
                .extracting(Step::kind)
                .containsExactly(StepKind.REVIEW);
    }

    @Test
    void courseFinished_planHasNoLesson() {
        assertThat(TodayPlanner.plan(new Input(10, 0, 0, List.of(), null, false))).isEmpty();
    }
}
