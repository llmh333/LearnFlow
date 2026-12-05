package com.learnflow.backend.curriculum;

import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.curriculum.dto.response.SourceResponse;
import java.util.Collection;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read side of the global curriculum. Content is shared by all users, so no userId here. */
@Service
@Transactional(readOnly = true)
public class CurriculumService {

    private final CourseRepository courseRepository;
    private final ContentSourceRepository sourceRepository;
    private final LessonRepository lessonRepository;
    private final KanaRepository kanaRepository;

    public CurriculumService(
            CourseRepository courseRepository,
            ContentSourceRepository sourceRepository,
            LessonRepository lessonRepository,
            KanaRepository kanaRepository) {
        this.courseRepository = courseRepository;
        this.sourceRepository = sourceRepository;
        this.lessonRepository = lessonRepository;
        this.kanaRepository = kanaRepository;
    }

    // shortcut: lazy-loads units/lessons/items per course (N+1); fine for a few courses, add a
    // fetch
    // join when the tree grows past N5–N3.
    public List<CourseResponse> listCourses() {
        return courseRepository.findAllByOrderByPositionAsc().stream()
                .map(CourseResponse::from)
                .toList();
    }

    public List<SourceResponse> listSources() {
        return sourceRepository.findAllByOrderByNameAsc().stream()
                .map(SourceResponse::from)
                .toList();
    }

    /** One course tree (units and lessons in order); 404 for an unknown key. */
    public CourseResponse getCourse(String courseKey) {
        return courseRepository
                .findByContentKey(courseKey)
                .map(CourseResponse::from)
                .orElseThrow(() -> new NotFoundException("Course not found: " + courseKey));
    }

    /** A lesson and what it teaches; 404 for an unknown key. */
    public LessonContentResponse getLessonContent(String lessonKey) {
        return lessonRepository
                .findByContentKey(lessonKey)
                .map(LessonContentResponse::from)
                .orElseThrow(() -> new NotFoundException("Lesson not found: " + lessonKey));
    }

    /** Every kana of one script in table order. */
    public List<KanaResponse> listKana(KanaScript script) {
        return kanaRepository.findByScriptOrderByPositionAsc(script).stream()
                .map(KanaResponse::from)
                .toList();
    }

    public List<KanaResponse> getKana(Collection<Long> ids) {
        return kanaRepository.findAllById(ids).stream().map(KanaResponse::from).toList();
    }
}
