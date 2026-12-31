package com.learnflow.backend.learning;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.billing.BillingService;
import com.learnflow.backend.billing.BillingService.CourseLimit;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.ConflictException;
import com.learnflow.backend.common.error.ForbiddenException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.ContentStatus;
import com.learnflow.backend.curriculum.domain.KanaGroup;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.LessonSummaryResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.UnitResponse;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
import com.learnflow.backend.learning.domain.LessonProgress;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.dto.response.CompleteLessonResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.KanaProgressResponse;
import com.learnflow.backend.learning.dto.response.TestOutResponse;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.dto.response.CardStatusResponse;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class LearningServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final String COURSE = "ja.course.kana";

    private static final KanaResponse A = kana(1L, "あ", "a");
    private static final KanaResponse I = kana(2L, "い", "i");
    private static final KanaResponse KA = kana(3L, "か", "ka");

    @Mock private LessonProgressRepository progressRepository;
    @Mock private ActivityLogRepository activityRepository;
    @Mock private CurriculumService curriculumService;
    @Mock private SrsService srsService;
    @Mock private AccountService accountService;
    @Mock private BillingService billingService;

    /** Progress rows the fake repository holds. */
    private final List<LessonProgress> stored = new ArrayList<>();

    private LearningService service() {
        return new LearningService(
                progressRepository,
                activityRepository,
                curriculumService,
                srsService,
                accountService,
                billingService,
                CLOCK,
                new Random(1));
    }

    private static KanaResponse kana(Long id, String character, String romaji) {
        return new KanaResponse(
                id,
                "ja.kana.hira." + romaji,
                character,
                romaji,
                KanaScript.HIRAGANA,
                KanaGroup.BASIC,
                romaji,
                id.intValue());
    }

    private static LessonSummaryResponse lesson(Long id, String key, int position) {
        return new LessonSummaryResponse(id, key, position, key, ContentStatus.DRAFT, 1);
    }

    @BeforeEach
    void course() {
        UnitResponse u1 =
                new UnitResponse(
                        1L,
                        "ja.kana.u01",
                        1,
                        "Unit 1",
                        null,
                        List.of(),
                        ContentStatus.DRAFT,
                        List.of(lesson(11L, "l11", 1), lesson(12L, "l12", 2)));
        UnitResponse u2 =
                new UnitResponse(
                        2L,
                        "ja.kana.u02",
                        2,
                        "Unit 2",
                        null,
                        List.of(),
                        ContentStatus.DRAFT,
                        List.of(lesson(21L, "l21", 1)));
        when(curriculumService.getCourse(COURSE))
                .thenReturn(
                        new CourseResponse(
                                100L,
                                COURSE,
                                "ja",
                                null,
                                "Kana",
                                null,
                                ContentStatus.DRAFT,
                                List.of(u1, u2)));
        when(curriculumService.getLessonContent("l11"))
                .thenReturn(
                        new LessonContentResponse(
                                11L,
                                "l11",
                                "l11",
                                "ja.kana.u01",
                                COURSE,
                                List.of(A, I),
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(),
                                null));
        when(curriculumService.getLessonContent("l12"))
                .thenReturn(
                        new LessonContentResponse(
                                12L,
                                "l12",
                                "l12",
                                "ja.kana.u01",
                                COURSE,
                                List.of(KA),
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(),
                                null));
        when(curriculumService.getLessonContent("l21"))
                .thenReturn(
                        new LessonContentResponse(
                                21L,
                                "l21",
                                "l21",
                                "ja.kana.u02",
                                COURSE,
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(),
                                null));
        when(progressRepository.findByUserIdAndLessonIdIn(eq(1L), anyList()))
                .thenAnswer(inv -> List.copyOf(stored));
        when(progressRepository.findByUserIdAndLessonId(eq(1L), any()))
                .thenAnswer(inv ->
                        stored.stream()
                                .filter(p -> p.getLessonId().equals(inv.getArgument(1)))
                                .findFirst());
        when(progressRepository.save(any()))
                .thenAnswer(inv -> {
                    LessonProgress p = inv.getArgument(0);
                    if (!stored.contains(p)) {
                        stored.add(p);
                    }
                    return p;
                });
        when(accountService.studyLanguage(1L)).thenReturn("ja");
        when(curriculumService.languageOfKey(anyString())).thenReturn("ja");
        when(accountService.getProfile(1L))
                .thenReturn(
                        new ProfileResponse(
                                "Asia/Ho_Chi_Minh", null, 10, 10, null, "ja", false, 20));
    }

    @Test
    void newUser_seesOnlyTheFirstLessonOpen() {
        CourseProgressResponse progress = service().getCourseProgress(1L, COURSE);

        assertThat(progress.nextLessonKey()).isEqualTo("l11");
        assertThat(progress.units().getFirst().lessons())
                .extracting(CourseProgressResponse.LessonProgressResponse::state)
                .containsExactly(LessonState.AVAILABLE, LessonState.LOCKED);
        assertThat(progress.units().get(0).canTestOut()).isTrue();
        assertThat(progress.units().get(1).canTestOut()).isFalse();
    }

    @Test
    void lockedLesson_cannotBeOpenedOrCompleted() {
        assertThatThrownBy(() -> service().getLesson(1L, "l12"))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service().completeLesson(1L, "l12", 90, 60))
                .isInstanceOf(ConflictException.class);
        verify(srsService, never()).createCards(any(), any(), any(), anyList(), anyBoolean());
    }

    /** Unit 1 is free; {@code keepFreeLessons} done before {@code saleStart} keep the course. */
    private void limitToUnit1(int keepFreeLessons, Instant saleStart) {
        when(billingService.courseLimit(1L, COURSE))
                .thenReturn(Optional.of(new CourseLimit(1, keepFreeLessons, saleStart)));
    }

    @Test
    void lessonsOutsideThePlan_cannotBeReachedAnyWay() {
        limitToUnit1(3, NOW);
        LearningService service = service();
        service.completeLesson(1L, "l11", 90, 60);
        service.completeLesson(1L, "l12", 90, 60);

        CourseProgressResponse progress = service.getCourseProgress(1L, COURSE);

        assertThat(progress.nextLessonKey()).isNull();
        assertThat(progress.units().get(1).lessons().getFirst().state()).isEqualTo(LessonState.PRO);
        assertThat(progress.units().get(1).canTestOut()).isFalse();
        assertThatThrownBy(() -> service.getLesson(1L, "l21"))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.completeLesson(1L, "l21", 90, 60))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.getUnitTest(1L, COURSE, "ja.kana.u02"))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.testOutUnit(1L, COURSE, "ja.kana.u02", 100, 60))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.getCourseTest(1L, COURSE))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.testOutCourse(1L, COURSE, 100, 60))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void position_staysInTheLastUnitThePlanAllows() {
        limitToUnit1(3, NOW);
        List<CourseResponse> courses = List.of(curriculumService.getCourse(COURSE));
        when(curriculumService.listCourses("ja")).thenReturn(courses);
        service().testOutCourse(1L, COURSE, 100, 60);

        assertThat(service().position(1L, "ja").unitKey()).isEqualTo("ja.kana.u01");
    }

    @Test
    void courseTest_skipsOnlyWhatThePlanAllows() {
        limitToUnit1(3, NOW);

        TestOutResponse result = service().testOutCourse(1L, COURSE, 100, 60);

        assertThat(result.testedOutLessonKeys()).containsExactly("l11", "l12");
        assertThat(service().getCourseProgress(1L, COURSE).units().get(1).lessons().getFirst())
                .extracting(CourseProgressResponse.LessonProgressResponse::state)
                .isEqualTo(LessonState.PRO);
    }

    @Test
    void doneLessonsStayOpenWhenThePlanEnds() {
        LearningService service = service();
        service.testOutCourse(1L, COURSE, 100, 60);
        limitToUnit1(4, NOW);

        assertThat(service.getLesson(1L, "l21").state()).isEqualTo(LessonState.TESTED_OUT);
    }

    @Test
    void courseStudiedEnoughBeforeTheSale_staysFree() {
        LearningService service = service();
        service.completeLesson(1L, "l11", 90, 60);
        service.completeLesson(1L, "l12", 90, 60);

        limitToUnit1(2, NOW.plusSeconds(1));
        assertThat(service.getCourseProgress(1L, COURSE).nextLessonKey()).isEqualTo("l21");

        // Lessons done once the sale is open do not count, nor does anything while it has no date.
        limitToUnit1(2, NOW);
        assertThat(service.getCourseProgress(1L, COURSE).nextLessonKey()).isNull();
        limitToUnit1(2, null);
        assertThat(service.getCourseProgress(1L, COURSE).nextLessonKey()).isNull();
    }

    @Test
    void completeLesson_createsCardsAndOpensTheNextLesson() {
        when(srsService.createCards(1L, "ja", CardTarget.KANA, List.of(1L, 2L), false))
                .thenReturn(2);

        CompleteLessonResponse result = service().completeLesson(1L, "l11", 90, 60);

        assertThat(result.state()).isEqualTo(LessonState.COMPLETED);
        assertThat(result.newCards()).isEqualTo(2);
        assertThat(result.nextLessonKey()).isEqualTo("l12");
        assertThat(service().getLesson(1L, "l12").state()).isEqualTo(LessonState.AVAILABLE);
    }

    @Test
    void completeLesson_atDailyNewItemLimit_is409() {
        when(srsService.newCardsToday(1L)).thenReturn(10L);

        assertThatThrownBy(() -> service().completeLesson(1L, "l11", 90, 60))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("limit");
        assertThat(stored).isEmpty();
    }

    @Test
    void completeAssessment_isNotHeldByTheDailyNewItemLimit() {
        when(srsService.newCardsToday(1L)).thenReturn(10L);
        when(curriculumService.getLessonContent("l11"))
                .thenReturn(
                        new LessonContentResponse(
                                11L,
                                "l11",
                                "l11",
                                "ja.kana.u01",
                                COURSE,
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(),
                                null));

        assertThat(service().completeLesson(1L, "l11", 90, 60).score()).isEqualTo(90);
    }

    @Test
    void completeLessonAgain_keepsBestScoreWithoutNewCardsOrLimitCheck() {
        service().completeLesson(1L, "l11", 90, 60);
        when(srsService.newCardsToday(1L)).thenReturn(99L);

        CompleteLessonResponse again = service().completeLesson(1L, "l11", 60, 60);

        assertThat(again.score()).isEqualTo(90);
        assertThat(again.newCards()).isZero();
    }

    @Test
    void testOut_belowPassScore_storesNothing() {
        TestOutResponse result = service().testOutUnit(1L, COURSE, "ja.kana.u01", 79, 120);

        assertThat(result.passed()).isFalse();
        assertThat(stored).isEmpty();
        verify(srsService, never()).createCards(any(), any(), any(), anyList(), anyBoolean());
    }

    @Test
    void testOut_passed_skipsTheUnitWithKnownCardsAndOpensTheNextUnit() {
        TestOutResponse result = service().testOutUnit(1L, COURSE, "ja.kana.u01", 85, 120);

        assertThat(result.passed()).isTrue();
        assertThat(result.testedOutLessonKeys()).containsExactly("l11", "l12");
        assertThat(result.nextLessonKey()).isEqualTo("l21");
        verify(srsService).createCards(1L, "ja", CardTarget.KANA, List.of(1L, 2L), true);
        verify(srsService).createCards(1L, "ja", CardTarget.KANA, List.of(3L), true);
    }

    @Test
    void unitTest_listsWhatEveryLessonOfTheUnitTeaches() {
        assertThat(service().getUnitTest(1L, COURSE, "ja.kana.u01").lessons())
                .flatExtracting(LessonContentResponse::kana)
                .extracting(KanaResponse::character)
                .containsExactly("あ", "い", "か");
    }

    @Test
    void unitTask_opensOnlyWhenEveryLessonIsDone() {
        assertThatThrownBy(() -> service().getUnitTask(1L, COURSE, "ja.kana.u01"))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service().getUnitTask(1L, COURSE, "nope"))
                .isInstanceOf(NotFoundException.class);

        service().testOutUnit(1L, COURSE, "ja.kana.u01", 85, 120);
        service().getUnitTask(1L, COURSE, "ja.kana.u01");
        verify(curriculumService).getUnitTask("ja.kana.u01");
    }

    @Test
    void testOut_lockedUnit_is409() {
        assertThatThrownBy(() -> service().getUnitTest(1L, COURSE, "ja.kana.u02"))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service().testOutUnit(1L, COURSE, "ja.kana.u02", 100, 120))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void kanaChart_mapsCardsToMastery() {
        when(curriculumService.listKana(KanaScript.HIRAGANA)).thenReturn(List.of(A, I, KA));
        when(srsService.cardStatuses(1L, CardTarget.KANA, List.of(1L, 2L, 3L)))
                .thenReturn(
                        List.of(
                                new CardStatusResponse(1L, CardState.LEARNING, 0, NOW),
                                new CardStatusResponse(2L, CardState.REVIEW, 30, NOW)));

        List<KanaProgressResponse> chart = service().kanaChart(1L, KanaScript.HIRAGANA);

        assertThat(chart)
                .extracting(KanaProgressResponse::mastery)
                .containsExactly(Mastery.LEARNING, Mastery.MASTERED, Mastery.NOT_STARTED);
    }

    @Test
    void completeLesson_createsCardsForWordsAndKanjiToo() {
        WordItemResponse word =
                new WordItemResponse(
                        7L,
                        "ja.word.kore",
                        "ja",
                        null,
                        "これ",
                        List.of("cái này"),
                        List.of(),
                        "n5",
                        null);
        HanCharacterItemResponse kanji =
                new HanCharacterItemResponse(
                        8L,
                        "ja.kanji.本",
                        "ja",
                        "本",
                        List.of("sách"),
                        List.of("BẢN"),
                        List.of("ホン"),
                        List.of("もと"),
                        (short) 5,
                        "n5");
        when(curriculumService.getLessonContent("l11"))
                .thenReturn(
                        new LessonContentResponse(
                                11L,
                                "l11",
                                "l11",
                                "ja.kana.u01",
                                COURSE,
                                List.of(),
                                List.of(word),
                                List.of(kanji),
                                List.of(),
                                List.of(),
                                null));
        when(srsService.createCards(1L, "ja", CardTarget.WORD, List.of(7L), false)).thenReturn(1);
        when(srsService.createCards(1L, "ja", CardTarget.HAN_CHARACTER, List.of(8L), false))
                .thenReturn(1);

        assertThat(service().completeLesson(1L, "l11", 80, 60).newCards()).isEqualTo(2);
    }

    @Test
    void doneUnit_doesNotWaitForALessonOfCharactersOnly() {
        CourseResponse course = curriculumService.getCourse(COURSE);
        when(curriculumService.listCourses()).thenReturn(List.of(course));
        assertThatThrownBy(() -> service().doneUnit(1L, "ja.kana.u01"))
                .isInstanceOf(BadRequestException.class);

        service().completeLesson(1L, "l11", 90, 60);
        assertThatThrownBy(() -> service().doneUnit(1L, "ja.kana.u01"))
                .isInstanceOf(BadRequestException.class);

        when(curriculumService.getLessonContent("l12"))
                .thenReturn(
                        new LessonContentResponse(
                                12L,
                                "l12",
                                "l12",
                                "ja.kana.u01",
                                COURSE,
                                List.of(),
                                List.of(),
                                List.of(
                                        new HanCharacterItemResponse(
                                                8L,
                                                "ja.kanji.本",
                                                "ja",
                                                "本",
                                                List.of("sách"),
                                                List.of("BẢN"),
                                                List.of("ホン"),
                                                List.of("もと"),
                                                (short) 5,
                                                "n5")),
                                List.of(),
                                List.of(),
                                null));

        assertThat(service().doneUnit(1L, "ja.kana.u01").key()).isEqualTo("ja.kana.u01");
    }

    @Test
    void completeLesson_logsTheActivityWithItsDurationCappedAtAnHour() {
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 1));

        service().completeLesson(1L, "l11", 90, 99_999);

        ArgumentCaptor<ActivityLog> log = ArgumentCaptor.forClass(ActivityLog.class);
        verify(activityRepository).save(log.capture());
        assertThat(log.getValue().getActivityType()).isEqualTo(ActivityType.LESSON);
        assertThat(log.getValue().getLessonId()).isEqualTo(11L);
        assertThat(log.getValue().getCourseId()).isEqualTo(100L);
        assertThat(log.getValue().getLocalDate()).isEqualTo(LocalDate.of(2026, 1, 1));
        assertThat(log.getValue().getDurationSeconds()).isEqualTo(ActivityLog.MAX_DURATION_SECONDS);
    }

    @Test
    void failedTestOut_stillCountsAsStudying() {
        service().testOutUnit(1L, COURSE, "ja.kana.u01", 50, 90);

        ArgumentCaptor<ActivityLog> log = ArgumentCaptor.forClass(ActivityLog.class);
        verify(activityRepository).save(log.capture());
        assertThat(log.getValue().getActivityType()).isEqualTo(ActivityType.TEST_OUT);
        assertThat(log.getValue().getDurationSeconds()).isEqualTo(90);
    }

    @Test
    void courseTest_takesUnfinishedLessonsOfEveryUnit() {
        service().completeLesson(1L, "l11", 90, null);

        assertThat(service().getCourseTest(1L, COURSE).lessons())
                .extracting(LessonContentResponse::key)
                .containsExactly("l12", "l21");
    }

    @Test
    void courseTest_keepsTheClosingAssessmentUnseen() {
        CourseResponse course = curriculumService.getCourse(COURSE);
        LessonSummaryResponse assessment =
                new LessonSummaryResponse(31L, "l31", 1, "l31", ContentStatus.DRAFT, 0);
        List<UnitResponse> units = new ArrayList<>(course.units());
        units.add(
                new UnitResponse(
                        3L,
                        "ja.kana.u03",
                        3,
                        "Unit 3",
                        null,
                        List.of(),
                        ContentStatus.DRAFT,
                        List.of(assessment)));
        when(curriculumService.getCourse(COURSE))
                .thenReturn(
                        new CourseResponse(
                                100L,
                                COURSE,
                                "ja",
                                null,
                                "Kana",
                                null,
                                ContentStatus.DRAFT,
                                units));

        assertThat(service().getCourseTest(1L, COURSE).lessons())
                .extracting(LessonContentResponse::key)
                .doesNotContain("l31")
                .hasSize(3);
    }

    @Test
    void passedCourseTestOut_skipsEveryUnfinishedLessonOfTheCourse() {
        TestOutResponse result = service().testOutCourse(1L, COURSE, 90, 300);

        assertThat(result.passed()).isTrue();
        assertThat(result.testedOutLessonKeys()).containsExactly("l11", "l12", "l21");
        assertThat(result.nextLessonKey()).isNull();
        assertThatThrownBy(() -> service().getCourseTest(1L, COURSE))
                .isInstanceOf(ConflictException.class);
    }
}
