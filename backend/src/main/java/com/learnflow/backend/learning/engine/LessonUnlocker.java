package com.learnflow.backend.learning.engine;

import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.LessonStatus;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Sequential unlock (D19): the first lesson of a course is open; every other lesson opens once the
 * lesson before it is completed or tested out. Pure.
 */
public final class LessonUnlocker {

    private LessonUnlocker() {}

    /**
     * @param orderedLessonIds every lesson of the course, in course order
     * @param progress stored progress by lesson id; missing means not started
     * @return the state of each lesson, in course order
     */
    public static Map<Long, LessonState> states(
            List<Long> orderedLessonIds, Map<Long, LessonStatus> progress) {
        Map<Long, LessonState> states = new LinkedHashMap<>();
        boolean previousDone = true;
        for (Long id : orderedLessonIds) {
            LessonStatus status = progress.get(id);
            LessonState state;
            if (status == LessonStatus.COMPLETED) {
                state = LessonState.COMPLETED;
            } else if (status == LessonStatus.TESTED_OUT) {
                state = LessonState.TESTED_OUT;
            } else {
                state = previousDone ? LessonState.AVAILABLE : LessonState.LOCKED;
            }
            states.put(id, state);
            previousDone = state.isDone();
        }
        return states;
    }
}
