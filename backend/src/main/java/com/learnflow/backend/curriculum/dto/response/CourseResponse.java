package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.ContentStatus;
import com.learnflow.backend.curriculum.domain.Course;
import com.learnflow.backend.curriculum.domain.Lesson;
import com.learnflow.backend.curriculum.domain.Unit;
import java.util.List;

/** Course tree: course → units → lessons (without lesson items). */
public record CourseResponse(
        Long id,
        String key,
        String language,
        /** Level code, e.g. N5; null for courses outside a framework (Kana). */
        String level,
        String title,
        String description,
        ContentStatus status,
        List<UnitResponse> units) {

    public record UnitResponse(
            Long id,
            String key,
            int position,
            String title,
            String description,
            /** "Bây giờ bạn có thể…" statements (D34); empty when the unit has none. */
            List<String> canDo,
            ContentStatus status,
            List<LessonSummaryResponse> lessons) {

        static UnitResponse from(Unit u) {
            return new UnitResponse(
                    u.getId(),
                    u.getContentKey(),
                    u.getPosition(),
                    u.getTitle(),
                    u.getDescription(),
                    List.copyOf(u.getCanDo()),
                    u.getStatus(),
                    u.getLessons().stream().map(LessonSummaryResponse::from).toList());
        }
    }

    public record LessonSummaryResponse(
            Long id, String key, int position, String title, ContentStatus status, int itemCount) {

        static LessonSummaryResponse from(Lesson l) {
            return new LessonSummaryResponse(
                    l.getId(),
                    l.getContentKey(),
                    l.getPosition(),
                    l.getTitle(),
                    l.getStatus(),
                    l.getItems().size());
        }
    }

    public static CourseResponse from(Course c) {
        return new CourseResponse(
                c.getId(),
                c.getContentKey(),
                c.getLanguage().getCode(),
                c.getLevel() == null ? null : c.getLevel().getCode(),
                c.getTitle(),
                c.getDescription(),
                c.getStatus(),
                c.getUnits().stream().map(UnitResponse::from).toList());
    }
}
