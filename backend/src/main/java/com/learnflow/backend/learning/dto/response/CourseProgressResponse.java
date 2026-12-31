package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.learning.domain.LessonState;
import java.util.List;

/** A course tree with the user's state on every lesson. */
public record CourseProgressResponse(
        String key,
        String title,
        String description,
        /** First lesson the user can study now; null when all are done or the rest needs Pro. */
        String nextLessonKey,
        List<UnitProgressResponse> units) {

    public record UnitProgressResponse(
            String key,
            String title,
            String description,
            /** "Bây giờ bạn có thể…" statements of the unit (D34). */
            List<String> canDo,
            /** The unit's first lesson is open and some lesson in it is not done yet. */
            boolean canTestOut,
            List<LessonProgressResponse> lessons) {}

    public record LessonProgressResponse(
            String key, String title, int itemCount, LessonState state, Integer score) {}
}
