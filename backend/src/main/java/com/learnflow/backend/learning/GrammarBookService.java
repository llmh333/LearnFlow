package com.learnflow.backend.learning;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.LessonProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.UnitProgressResponse;
import com.learnflow.backend.learning.dto.response.GrammarBookItemResponse;
import com.learnflow.backend.learning.dto.response.GrammarPointResponse;
import com.learnflow.backend.learning.dto.response.GrammarPointResponse.GrammarLessonResponse;
import com.learnflow.backend.learning.engine.MasteryRule;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.dto.response.CardStatusResponse;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The grammar book (D64): every grammar point of the courses, where it is taught and how well the
 * learner knows it. Points of lessons not done yet are listed too, as reference.
 */
@Service
@Transactional(readOnly = true)
public class GrammarBookService {

    private final LearningService learningService;
    private final CurriculumService curriculumService;
    private final SrsService srsService;
    private final MistakeService mistakeService;
    private final AccountService accountService;

    public GrammarBookService(
            LearningService learningService,
            CurriculumService curriculumService,
            SrsService srsService,
            MistakeService mistakeService,
            AccountService accountService) {
        this.accountService = accountService;
        this.learningService = learningService;
        this.curriculumService = curriculumService;
        this.srsService = srsService;
        this.mistakeService = mistakeService;
    }

    /** A grammar point and every lesson teaching it, in course order. */
    private record Taught(
            GrammarItemResponse grammar,
            String courseTitle,
            UnitProgressResponse firstUnit,
            List<GrammarLessonResponse> lessons) {}

    public List<GrammarBookItemResponse> list(Long userId) {
        Map<Long, Taught> taught = taught(userId);
        Map<Long, Mastery> mastery = mastery(userId, taught.keySet());
        Map<Long, Integer> mistakes = mistakeService.openCountsByGrammarPoint(userId);
        return taught.values().stream()
                .map(t ->
                        new GrammarBookItemResponse(
                                t.grammar().key(),
                                t.grammar().pattern(),
                                t.grammar().meaningVi(),
                                t.grammar().level(),
                                t.courseTitle(),
                                t.firstUnit().key(),
                                t.firstUnit().title(),
                                mastery.getOrDefault(t.grammar().id(), Mastery.NOT_STARTED),
                                mistakes.getOrDefault(t.grammar().id(), 0)))
                .toList();
    }

    /** One grammar point; 404 for a key no course teaches. */
    public GrammarPointResponse get(Long userId, String key) {
        Taught t =
                taught(userId).values().stream()
                        .filter(x -> x.grammar().key().equals(key))
                        .findFirst()
                        .orElseThrow(
                                () -> new NotFoundException("Grammar point not found: " + key));
        Long id = t.grammar().id();
        return new GrammarPointResponse(
                t.grammar(),
                mastery(userId, List.of(id)).getOrDefault(id, Mastery.NOT_STARTED),
                t.lessons(),
                mistakeService.openCountsByGrammarPoint(userId).getOrDefault(id, 0));
    }

    // shortcut: loads every lesson's content per request, like LearningService.practicePool; fine
    // for N5–N4, cache lesson content when the course tree grows.
    private Map<Long, Taught> taught(Long userId) {
        Map<Long, Taught> taught = new LinkedHashMap<>();
        String language = accountService.studyLanguage(userId);
        for (CourseResponse tree : curriculumService.listCourses(language)) {
            CourseProgressResponse course = learningService.getCourseProgress(userId, tree.key());
            for (UnitProgressResponse unit : course.units()) {
                for (LessonProgressResponse lesson : unit.lessons()) {
                    for (GrammarItemResponse g :
                            curriculumService.getLessonContent(lesson.key()).grammar()) {
                        taught.computeIfAbsent(
                                        g.id(),
                                        id ->
                                                new Taught(
                                                        g, course.title(), unit, new ArrayList<>()))
                                .lessons()
                                .add(
                                        new GrammarLessonResponse(
                                                lesson.key(),
                                                lesson.title(),
                                                unit.title(),
                                                lesson.state()));
                    }
                }
            }
        }
        return taught;
    }

    private Map<Long, Mastery> mastery(Long userId, Collection<Long> ids) {
        return srsService.cardStatuses(userId, CardTarget.GRAMMAR_POINT, ids).stream()
                .collect(
                        Collectors.toMap(
                                CardStatusResponse::targetId,
                                c -> MasteryRule.of(c.state(), c.intervalDays()),
                                (a, b) -> a));
    }
}
