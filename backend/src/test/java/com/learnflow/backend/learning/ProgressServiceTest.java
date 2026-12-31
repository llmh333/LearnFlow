package com.learnflow.backend.learning;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.ContentStatus;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.LessonSummaryResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.UnitResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.LessonProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.UnitProgressResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolKanaResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolSentenceResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.MemoryResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.SkillScoreResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.learning.engine.SkillScorer;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import com.learnflow.backend.learning.engine.TodayPlanner.StepKind;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.dto.response.AnswerCountResponse;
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
    @Mock private SkillService skillService;
    @Mock private MistakeService mistakeService;

    private ProgressService service() {
        return new ProgressService(
                activityRepository,
                learningService,
                curriculumService,
                srsService,
                accountService,
                skillService,
                mistakeService);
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

    private static PracticePoolResponse pool(boolean sentences, boolean kana) {
        return new PracticePoolResponse(
                List.of(),
                sentences
                        ? List.of(
                                new PoolSentenceResponse(
                                        "n.u1",
                                        new SentenceItemResponse(
                                                1L, "s1", "私です。", "わたしです。", null, "Là tôi.")))
                        : List.of(),
                kana
                        ? List.of(
                                new PoolKanaResponse(
                                        "k.u1",
                                        new KanaResponse(1L, "a", "あ", "a", null, null, "a", 1)))
                        : List.of(),
                List.of());
    }

    /** Exercise scores of the last days as the skill service would compute them. */
    private void scores(Map<Skill, Total> totals) {
        when(skillService.scores(eq(1L), eq(TODAY), anyInt()))
                .thenReturn(SkillScorer.scores(totals));
    }

    @BeforeEach
    void setUp() {
        scores(Map.of());
        when(learningService.practicePool(1L)).thenReturn(pool(false, false));
        when(accountService.today(1L)).thenReturn(TODAY);
        when(accountService.studyLanguage(1L)).thenReturn("ja");
        when(accountService.getProfile(1L))
                .thenReturn(
                        new ProfileResponse(
                                "Asia/Ho_Chi_Minh", null, 10, 10, null, "ja", false, 20));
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
        when(curriculumService.listCourses("ja")).thenReturn(List.of(kana, n5));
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

    private void finishFirstN5Lesson() {
        when(learningService.practicePool(1L)).thenReturn(pool(true, true));
        when(learningService.getCourseProgress(1L, "n5"))
                .thenReturn(
                        new CourseProgressResponse(
                                "n5",
                                "N5",
                                null,
                                null,
                                List.of(unit("n.u1", List.of(), LessonState.COMPLETED))));
    }

    private Skill practiceSkill() {
        return service().today(1L).steps().stream()
                .filter(s -> s.kind() == StepKind.PRACTICE)
                .findFirst()
                .map(TodayResponse.StepResponse::skill)
                .orElse(null);
    }

    @Test
    void today_nothingToPractise_hasNoPracticeStep() {
        assertThat(service().today(1L).steps())
                .extracting(TodayResponse.StepResponse::kind)
                .doesNotContain(StepKind.PRACTICE);
    }

    @Test
    void today_onlyKanaDone_practisesAKanaSkillNotSpeaking() {
        when(learningService.practicePool(1L)).thenReturn(pool(false, true));

        // Speaking is never scored but needs sentences; listening is the first open skill.
        assertThat(practiceSkill()).isEqualTo(Skill.LISTENING);
    }

    @Test
    void today_afterAnN5Lesson_practisesTheWeakestSkill() {
        finishFirstN5Lesson();
        scores(
                Map.of(
                        Skill.SPEAKING, new Total(90, 1),
                        Skill.LISTENING, new Total(40, 1),
                        Skill.READING, new Total(90, 1),
                        Skill.WRITING, new Total(90, 1)));

        assertThat(service().today(1L).steps())
                .filteredOn(s -> s.kind() == StepKind.PRACTICE)
                .singleElement()
                .satisfies(s -> {
                    assertThat(s.skill()).isEqualTo(Skill.LISTENING);
                    assertThat(s.done()).isFalse();
                });
    }

    @Test
    void today_aSkillNeverPractised_comesBeforeAScoreOfZero() {
        finishFirstN5Lesson();
        scores(
                Map.of(
                        Skill.SPEAKING, new Total(0, 1),
                        Skill.LISTENING, new Total(90, 1),
                        Skill.READING, new Total(90, 1)));

        assertThat(practiceSkill()).isEqualTo(Skill.WRITING);
    }

    @Test
    void today_atTheDailyLimit_offersAnAssessmentButNoLessonWithNewItems() {
        when(srsService.newCardsToday(1L)).thenReturn(10L);
        assertThat(service().today(1L).steps()).isEmpty();

        CourseResponse course =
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
                                        List.of(),
                                        ContentStatus.DRAFT,
                                        List.of(
                                                new LessonSummaryResponse(
                                                        101L,
                                                        "k.l2",
                                                        1,
                                                        "Assessment",
                                                        ContentStatus.DRAFT,
                                                        0)))));
        when(curriculumService.listCourses("ja")).thenReturn(List.of(course));
        assertThat(service().today(1L).steps())
                .extracting(TodayResponse.StepResponse::lessonKey)
                .containsExactly("k.l2");
    }

    @Test
    void today_reviewsDoNotChangeTheSkillToPractise() {
        finishFirstN5Lesson();
        scores(
                Map.of(
                        Skill.SPEAKING, new Total(90, 1),
                        Skill.LISTENING, new Total(80, 1),
                        Skill.READING, new Total(90, 1),
                        Skill.WRITING, new Total(90, 1)));
        // Many wrong listening-style reviews: they are memory (D54), not the listening score.
        when(srsService.answerCountsSince(eq(1L), any()))
                .thenReturn(List.of(new AnswerCountResponse(QuestionType.WORD_TO_MEANING, 50, 0)));

        assertThat(practiceSkill()).isEqualTo(Skill.LISTENING);
    }

    @Test
    void today_afterPractising_showsThatSkillDone() {
        finishFirstN5Lesson();
        when(skillService.practisedOn(1L, TODAY)).thenReturn(Skill.WRITING);

        assertThat(service().today(1L).steps())
                .filteredOn(s -> s.kind() == StepKind.PRACTICE)
                .singleElement()
                .satisfies(s -> {
                    assertThat(s.skill()).isEqualTo(Skill.WRITING);
                    assertThat(s.done()).isTrue();
                });
    }

    @Test
    void progress_hasEverySkillFromExercisesOnly_andReviewsAsMemory() {
        when(skillService.scores(1L, TODAY, 30))
                .thenReturn(SkillScorer.scores(Map.of(Skill.SPEAKING, new Total(150, 2))));
        when(srsService.answerCountsSince(1L, TODAY.minusDays(29)))
                .thenReturn(
                        List.of(
                                new AnswerCountResponse(QuestionType.AUDIO_TO_KANA, 4, 3),
                                new AnswerCountResponse(QuestionType.WORD_TO_MEANING, 6, 4)));

        ProgressResponse progress = service().progress(1L);

        assertThat(progress.skills())
                .containsExactly(
                        new SkillScoreResponse(Skill.SPEAKING, 75, 2),
                        new SkillScoreResponse(Skill.LISTENING, null, 0),
                        new SkillScoreResponse(Skill.READING, null, 0),
                        new SkillScoreResponse(Skill.WRITING, null, 0));
        assertThat(progress.memory()).isEqualTo(new MemoryResponse(7, 10, 70));
    }

    @Test
    void progress_withoutReviews_hasNoMemoryRate() {
        assertThat(service().progress(1L).memory()).isEqualTo(new MemoryResponse(0, 0, null));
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
        assertThat(today.needsPro()).isFalse();
    }

    @Test
    void today_onlyProLessonsLeft_saysSo() {
        when(learningService.getCourseProgress(1L, "kana"))
                .thenReturn(new CourseProgressResponse("kana", "Kana", null, null, List.of()));
        when(learningService.getCourseProgress(1L, "n5"))
                .thenReturn(
                        new CourseProgressResponse(
                                "n5",
                                "N5",
                                null,
                                null,
                                List.of(
                                        unit(
                                                "n5.u1",
                                                List.of(),
                                                LessonState.COMPLETED,
                                                LessonState.PRO))));

        assertThat(service().today(1L).needsPro()).isTrue();
    }
}
