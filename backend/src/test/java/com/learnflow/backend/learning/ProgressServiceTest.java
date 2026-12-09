package com.learnflow.backend.learning;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.ContentStatus;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.LessonSummaryResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.UnitResponse;
import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.LessonProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.UnitProgressResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.learning.engine.TodayPlanner.StepKind;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.dto.response.CardSummaryResponse;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ProgressServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 9);

    @Mock private ActivityLogRepository activityRepository;
    @Mock private LearningService learningService;
    @Mock private CurriculumService curriculumService;
    @Mock private SrsService srsService;
    @Mock private AccountService accountService;

    private ProgressService service() {
        return new ProgressService(
                activityRepository, learningService, curriculumService, srsService, accountService);
    }

    private static LessonSummaryResponse lesson(long id, String key) {
        return new LessonSummaryResponse(id, key, 1, "Title " + key, ContentStatus.DRAFT, 5);
    }

    private static UnitProgressResponse unit(
            String key, List<String> canDo, LessonState... states) {
        List<LessonProgressResponse> lessons = new java.util.ArrayList<>();
        for (int i = 0; i < states.length; i++) {
            lessons.add(new LessonProgressResponse(key + ".l" + i, "L" + i, 5, states[i], null));
        }
        return new UnitProgressResponse(key, key, null, canDo, false, lessons);
    }

    @BeforeEach
    void setUp() {
        when(accountService.today(1L)).thenReturn(TODAY);
        when(accountService.getProfile(1L))
                .thenReturn(new ProfileResponse("Asia/Ho_Chi_Minh", null, 10, 10, null));
        CourseResponse kana =
                new CourseResponse(
                        1L,
                        "kana",
                        "ja",
                        null,
                        "Kana",
                        null,
                        ContentStatus.DRAFT,
                        List.of(
                                new UnitResponse(
                                        10L,
                                        "k.u1",
                                        1,
                                        "U1",
                                        null,
                                        List.of("Đọc được Hiragana."),
                                        ContentStatus.DRAFT,
                                        List.of(lesson(100L, "k.l1"), lesson(101L, "k.l2")))));
        CourseResponse n5 =
                new CourseResponse(
                        2L,
                        "n5",
                        "ja",
                        "N5",
                        "N5",
                        null,
                        ContentStatus.DRAFT,
                        List.of(
                                new UnitResponse(
                                        20L,
                                        "n.u1",
                                        1,
                                        "N U1",
                                        null,
                                        List.of(),
                                        ContentStatus.DRAFT,
                                        List.of(lesson(200L, "n.l1")))));
        when(curriculumService.listCourses()).thenReturn(List.of(kana, n5));
        when(learningService.getCourseProgress(1L, "kana"))
                .thenReturn(
                        new CourseProgressResponse(
                                "kana",
                                "Kana",
                                null,
                                "k.l2",
                                List.of(
                                        unit(
                                                "k.u1",
                                                List.of("Đọc được Hiragana."),
                                                LessonState.COMPLETED,
                                                LessonState.AVAILABLE))));
        when(learningService.getCourseProgress(1L, "n5"))
                .thenReturn(
                        new CourseProgressResponse(
                                "n5",
                                "N5",
                                null,
                                "n.l1",
                                List.of(unit("n.u1", List.of(), LessonState.AVAILABLE))));
        when(activityRepository.sumSecondsByDaySince(eq(1L), any()))
                .thenReturn(
                        List.<Object[]>of(
                                new Object[] {TODAY, 540L},
                                new Object[] {TODAY.minusDays(1), 60L}));
        when(srsService.reviewMillisByDaySince(eq(1L), any()))
                .thenReturn(Map.of(TODAY, 60_000L, TODAY.minusDays(3), 30_000L));
    }

    @Test
    void today_reviewsFirstThenTheNextLessonOfTheFirstUnfinishedCourse() {
        when(srsService.dueCount(1L)).thenReturn(4L);
        when(activityRepository.findByUserIdAndLocalDateAndActivityType(
                        1L, TODAY, ActivityType.LESSON))
                .thenReturn(
                        List.of(
                                new ActivityLog(
                                        1L,
                                        Instant.EPOCH,
                                        TODAY,
                                        ActivityType.LESSON,
                                        100L,
                                        1L,
                                        540)));

        TodayResponse today = service().today(1L);

        assertThat(today.courseKey()).isEqualTo("kana");
        assertThat(today.minutesToday()).isEqualTo(10);
        assertThat(today.steps())
                .extracting(TodayResponse.StepResponse::kind, TodayResponse.StepResponse::done)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple(StepKind.REVIEW, false),
                        org.assertj.core.groups.Tuple.tuple(StepKind.LESSON, true));
        assertThat(today.steps().get(1).title()).isEqualTo("Title k.l1");
        assertThat(today.allDone()).isFalse();
        // Today and yesterday studied; 2 days ago missed (freeze), 3 days ago studied.
        assertThat(today.streak().current()).isEqualTo(3);
        assertThat(today.streak().studiedToday()).isTrue();
    }

    @Test
    void progress_showsTheWeekCoursesItemsAndCanDoOfFinishedUnitsOnly() {
        when(srsService.cardSummaries(1L))
                .thenReturn(
                        List.of(
                                new CardSummaryResponse(CardTarget.KANA, CardState.REVIEW, 30),
                                new CardSummaryResponse(CardTarget.KANA, CardState.NEW, 0),
                                new CardSummaryResponse(CardTarget.WORD, CardState.REVIEW, 2)));
        when(learningService.getCourseProgress(1L, "kana"))
                .thenReturn(
                        new CourseProgressResponse(
                                "kana",
                                "Kana",
                                null,
                                null,
                                List.of(
                                        unit(
                                                "k.u1",
                                                List.of("Đọc được Hiragana."),
                                                LessonState.COMPLETED,
                                                LessonState.TESTED_OUT))));

        ProgressResponse progress = service().progress(1L);

        assertThat(progress.lastWeek()).hasSize(7);
        assertThat(progress.lastWeek().getLast().date()).isEqualTo(TODAY);
        assertThat(progress.lastWeek().getLast().minutes()).isEqualTo(10);
        assertThat(progress.lastWeek().get(4).studied()).isFalse();
        assertThat(progress.courses())
                .extracting(ProgressResponse.CourseSummaryResponse::lessonsDone)
                .containsExactly(2, 0);
        assertThat(progress.items().getFirst().byMastery())
                .containsEntry(Mastery.MASTERED, 1)
                .containsEntry(Mastery.LEARNING, 1);
        assertThat(progress.canDo())
                .singleElement()
                .satisfies(c -> assertThat(c.statements()).containsExactly("Đọc được Hiragana."));
    }

    @Test
    void today_everyCourseDone_hasNoCourseAndOnlyReviews() {
        when(learningService.getCourseProgress(1L, "kana"))
                .thenReturn(new CourseProgressResponse("kana", "Kana", null, null, List.of()));
        when(learningService.getCourseProgress(1L, "n5"))
                .thenReturn(new CourseProgressResponse("n5", "N5", null, null, List.of()));
        when(srsService.dueCount(1L)).thenReturn(2L);

        TodayResponse today = service().today(1L);

        assertThat(today.courseKey()).isNull();
        assertThat(today.steps())
                .extracting(TodayResponse.StepResponse::kind)
                .containsExactly(StepKind.REVIEW);
    }
}
