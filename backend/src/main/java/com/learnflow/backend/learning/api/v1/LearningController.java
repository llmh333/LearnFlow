package com.learnflow.backend.learning.api.v1;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.dto.request.CompleteLessonRequest;
import com.learnflow.backend.learning.dto.request.TestOutRequest;
import com.learnflow.backend.learning.dto.response.CompleteLessonResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.KanaProgressResponse;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.learning.dto.response.TestOutResponse;
import com.learnflow.backend.learning.dto.response.UnitTestResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Learning.BASE)
public class LearningController {

    private final LearningService learningService;

    public LearningController(LearningService learningService) {
        this.learningService = learningService;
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
        return learningService.completeLesson(userId, lessonKey, request.score());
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
        return learningService.testOutUnit(userId, courseKey, unitKey, request.score());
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
