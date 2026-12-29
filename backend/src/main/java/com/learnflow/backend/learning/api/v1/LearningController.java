package com.learnflow.backend.learning.api.v1;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.UnitTaskResponse;
import com.learnflow.backend.learning.GrammarBookService;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.ProgressService;
import com.learnflow.backend.learning.SkillService;
import com.learnflow.backend.learning.dto.request.CompleteLessonRequest;
import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest;
import com.learnflow.backend.learning.dto.request.TestOutRequest;
import com.learnflow.backend.learning.dto.response.CompleteLessonResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseTestResponse;
import com.learnflow.backend.learning.dto.response.GrammarBookItemResponse;
import com.learnflow.backend.learning.dto.response.GrammarPointResponse;
import com.learnflow.backend.learning.dto.response.KanaProgressResponse;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse;
import com.learnflow.backend.learning.dto.response.TestOutResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.learning.dto.response.UnitTestResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Learning.BASE)
public class LearningController {

    private final LearningService learningService;
    private final ProgressService progressService;
    private final SkillService skillService;
    private final GrammarBookService grammarBookService;

    public LearningController(
            LearningService learningService,
            ProgressService progressService,
            SkillService skillService,
            GrammarBookService grammarBookService) {
        this.learningService = learningService;
        this.progressService = progressService;
        this.skillService = skillService;
        this.grammarBookService = grammarBookService;
    }

    /** {@code /api/v1/learning/grammar}: every grammar point and how well it is known (D64). */
    @GetMapping(ApiPaths.V1.Learning.GRAMMAR)
    public List<GrammarBookItemResponse> grammar(@AuthenticationPrincipal Long userId) {
        return grammarBookService.list(userId);
    }

    /** {@code /api/v1/learning/grammar/ja.grammar.n-mo}: one grammar point (D64). */
    @GetMapping(ApiPaths.V1.Learning.GRAMMAR_POINT)
    public GrammarPointResponse grammarPoint(
            @AuthenticationPrincipal Long userId, @PathVariable String grammarKey) {
        return grammarBookService.get(userId, grammarKey);
    }

    /** Records the exercises of a finished lesson part or practice session (D49). */
    @PostMapping(ApiPaths.V1.Learning.SKILL_ATTEMPTS)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void skillAttempts(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody SkillAttemptsRequest request) {
        skillService.record(userId, request.attempts());
    }

    @GetMapping(ApiPaths.V1.Learning.TODAY)
    public TodayResponse today(@AuthenticationPrincipal Long userId) {
        return progressService.today(userId);
    }

    @GetMapping(ApiPaths.V1.Learning.PROGRESS)
    public ProgressResponse progress(@AuthenticationPrincipal Long userId) {
        return progressService.progress(userId);
    }

    @GetMapping(ApiPaths.V1.Learning.COURSE_TEST)
    public CourseTestResponse courseTest(
            @AuthenticationPrincipal Long userId, @PathVariable String courseKey) {
        return learningService.getCourseTest(userId, courseKey);
    }

    @PostMapping(ApiPaths.V1.Learning.COURSE_TEST_OUT)
    public TestOutResponse testOutCourse(
            @AuthenticationPrincipal Long userId,
            @PathVariable String courseKey,
            @Valid @RequestBody TestOutRequest request) {
        return learningService.testOutCourse(
                userId, courseKey, request.score(), request.durationSeconds());
    }

    @GetMapping(ApiPaths.V1.Learning.COURSE)
    public CourseProgressResponse course(
            @AuthenticationPrincipal Long userId, @PathVariable String courseKey) {
        return learningService.getCourseProgress(userId, courseKey);
    }

    @GetMapping(ApiPaths.V1.Learning.LESSON)
    public LessonResponse lesson(
            @AuthenticationPrincipal Long userId, @PathVariable String lessonKey) {
        return learningService.getLesson(userId, lessonKey);
    }

    @PostMapping(ApiPaths.V1.Learning.LESSON_COMPLETE)
    public CompleteLessonResponse complete(
            @AuthenticationPrincipal Long userId,
            @PathVariable String lessonKey,
            @Valid @RequestBody CompleteLessonRequest request) {
        return learningService.completeLesson(
                userId, lessonKey, request.score(), request.durationSeconds());
    }

    @GetMapping(ApiPaths.V1.Learning.UNIT_TEST)
    public UnitTestResponse unitTest(
            @AuthenticationPrincipal Long userId,
            @PathVariable String courseKey,
            @PathVariable String unitKey) {
        return learningService.getUnitTest(userId, courseKey, unitKey);
    }

    @PostMapping(ApiPaths.V1.Learning.UNIT_TEST_OUT)
    public TestOutResponse testOut(
            @AuthenticationPrincipal Long userId,
            @PathVariable String courseKey,
            @PathVariable String unitKey,
            @Valid @RequestBody TestOutRequest request) {
        return learningService.testOutUnit(
                userId, courseKey, unitKey, request.score(), request.durationSeconds());
    }

    @GetMapping(ApiPaths.V1.Learning.UNIT_TASK)
    public UnitTaskResponse unitTask(
            @AuthenticationPrincipal Long userId,
            @PathVariable String courseKey,
            @PathVariable String unitKey) {
        return learningService.getUnitTask(userId, courseKey, unitKey);
    }

    /** {@code ?script=hiragana|katakana}. */
    @GetMapping(ApiPaths.V1.Learning.KANA)
    public List<KanaProgressResponse> kana(
            @AuthenticationPrincipal Long userId, @RequestParam String script) {
        return learningService.kanaChart(userId, parseScript(script));
    }

    private static KanaScript parseScript(String script) {
        try {
            return KanaScript.valueOf(script.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("script", "must be hiragana or katakana");
        }
    }
}
