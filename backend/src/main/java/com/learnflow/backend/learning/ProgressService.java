package com.learnflow.backend.learning;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.LessonSummaryResponse;
import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.LessonProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.UnitProgressResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.CanDoResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.CourseSummaryResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.DayResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.ItemCountResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.MemoryResponse;
import com.learnflow.backend.learning.dto.response.ProgressResponse.SkillScoreResponse;
import com.learnflow.backend.learning.dto.response.StreakResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse.StepResponse;
import com.learnflow.backend.learning.engine.MasteryRule;
import com.learnflow.backend.learning.engine.SkillScorer;
import com.learnflow.backend.learning.engine.StreakCalculator;
import com.learnflow.backend.learning.engine.StreakCalculator.Streak;
import com.learnflow.backend.learning.engine.TodayPlanner;
import com.learnflow.backend.learning.engine.TodayPlanner.DoneLesson;
import com.learnflow.backend.learning.engine.TodayPlanner.NextLesson;
import com.learnflow.backend.learning.engine.TodayPlanner.Step;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.dto.response.AnswerCountResponse;
import com.learnflow.backend.srs.dto.response.CardSummaryResponse;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Today's plan (D31) and the progress screen: read-only views built from logs and progress. */
@Service
@Transactional(readOnly = true)
public class ProgressService {

    private static final int WEEK = 7;

    /** Days of skill scores and of review accuracy on the progress screen (D49, D54). */
    static final int SKILL_CHART_DAYS = 30;

    /** Days of skill scores that pick today's practice skill (D52). */
    static final int WEAKEST_SKILL_DAYS = 14;

    private final ActivityLogRepository activityRepository;
    private final LearningService learningService;
    private final CurriculumService curriculumService;
    private final SrsService srsService;
    private final AccountService accountService;
    private final SkillService skillService;
    private final MistakeService mistakeService;

    public ProgressService(
            ActivityLogRepository activityRepository,
            LearningService learningService,
            CurriculumService curriculumService,
            SrsService srsService,
            AccountService accountService,
            SkillService skillService,
            MistakeService mistakeService) {
        this.skillService = skillService;
        this.mistakeService = mistakeService;
        this.activityRepository = activityRepository;
        this.learningService = learningService;
        this.curriculumService = curriculumService;
        this.srsService = srsService;
        this.accountService = accountService;
    }

    public TodayResponse today(Long userId) {
        LocalDate today = accountService.today(userId);
        ProfileResponse profile = accountService.getProfile(userId);
        List<CourseResponse> trees =
                curriculumService.listCourses(accountService.studyLanguage(userId));
        List<CourseProgressResponse> courses = courseProgress(userId, trees);
        Map<Long, LessonSummaryResponse> lessonsById =
                trees.stream()
                        .flatMap(c -> c.units().stream())
                        .flatMap(u -> u.lessons().stream())
                        .collect(Collectors.toMap(LessonSummaryResponse::id, Function.identity()));

        // D32: the course being learned is the first one with a lesson still open.
        CourseProgressResponse current =
                courses.stream().filter(c -> c.nextLessonKey() != null).findFirst().orElse(null);
        LessonSummaryResponse next =
                current == null
                        ? null
                        : lessonsById.values().stream()
                                .filter(l -> l.key().equals(current.nextLessonKey()))
                                .findFirst()
                                .orElse(null);
        // An assessment teaches nothing new, so the daily limit does not hold it back (D123).
        boolean limitReached =
                next != null
                        && next.itemCount() > 0
                        && srsService.newCardsToday(userId) >= profile.dailyNewItems();
        List<DoneLesson> doneToday =
                activityRepository
                        .findByUserIdAndLocalDateAndActivityType(userId, today, ActivityType.LESSON)
                        .stream()
                        .map(ActivityLog::getLessonId)
                        .filter(Objects::nonNull)
                        .distinct()
                        .map(lessonsById::get)
                        .filter(Objects::nonNull)
                        .map(l -> new DoneLesson(l.key(), l.title()))
                        .toList();
        // D53/D56: practice is open once a done lesson (Kana included) has something to practise.
        Set<Skill> open = learningService.practicePool(userId).openSkills();
        List<Step> steps =
                TodayPlanner.plan(
                        new TodayPlanner.Input(
                                profile.dailyMinutes(),
                                srsService.dueCount(userId),
                                srsService.reviewsOn(userId, today),
                                doneToday,
                                next == null ? null : new NextLesson(next.key(), next.title()),
                                limitReached,
                                !open.isEmpty(),
                                SkillScorer.weakest(
                                        skillService.scores(userId, today, WEAKEST_SKILL_DAYS),
                                        open),
                                skillService.practisedOn(userId, today),
                                mistakeService.dueCount(userId, today)));
        Map<LocalDate, Long> seconds = secondsByDay(userId, today);
        return new TodayResponse(
                today,
                profile.dailyMinutes(),
                minutes(seconds.get(today)),
                streak(seconds, today),
                current == null ? null : current.key(),
                current == null ? null : current.title(),
                steps.stream()
                        .map(s ->
                                new StepResponse(
                                        s.kind(),
                                        s.title(),
                                        s.lessonKey(),
                                        s.cardCount(),
                                        s.done(),
                                        s.skill(),
                                        s.mistakeCount()))
                        .toList(),
                steps.stream().allMatch(Step::done),
                seconds.keySet().stream()
                        .max(Comparator.naturalOrder())
                        .map(last -> (int) ChronoUnit.DAYS.between(last, today))
                        .orElse(null),
                current == null
                        && courses.stream()
                                .flatMap(c -> c.units().stream())
                                .flatMap(u -> u.lessons().stream())
                                .anyMatch(l -> l.state() == LessonState.PRO));
    }

    public ProgressResponse progress(Long userId) {
        LocalDate today = accountService.today(userId);
        ProfileResponse profile = accountService.getProfile(userId);
        List<CourseProgressResponse> courses =
                courseProgress(
                        userId,
                        curriculumService.listCourses(accountService.studyLanguage(userId)));
        Map<LocalDate, Long> seconds = secondsByDay(userId, today);

        List<DayResponse> lastWeek = new ArrayList<>();
        for (int back = WEEK - 1; back >= 0; back--) {
            LocalDate day = today.minusDays(back);
            lastWeek.add(new DayResponse(day, minutes(seconds.get(day)), seconds.containsKey(day)));
        }

        List<CourseSummaryResponse> summaries = new ArrayList<>();
        List<CanDoResponse> canDo = new ArrayList<>();
        for (CourseProgressResponse course : courses) {
            List<LessonProgressResponse> lessons =
                    course.units().stream().flatMap(u -> u.lessons().stream()).toList();
            summaries.add(
                    new CourseSummaryResponse(
                            course.key(),
                            course.title(),
                            (int) lessons.stream().filter(l -> l.state().isDone()).count(),
                            lessons.size()));
            for (UnitProgressResponse unit : course.units()) {
                boolean finished =
                        !unit.lessons().isEmpty()
                                && unit.lessons().stream().allMatch(l -> l.state().isDone());
                if (finished && !unit.canDo().isEmpty()) {
                    canDo.add(
                            new CanDoResponse(
                                    course.title(), unit.key(), unit.title(), unit.canDo()));
                }
            }
        }

        return new ProgressResponse(
                streak(seconds, today),
                profile.dailyMinutes(),
                lastWeek,
                summaries,
                itemCounts(srsService.cardSummaries(userId)),
                canDo,
                skillService.scores(userId, today, SKILL_CHART_DAYS).values().stream()
                        .map(s -> new SkillScoreResponse(s.skill(), s.score(), s.count()))
                        .toList(),
                memory(userId, today));
    }

    /** Review accuracy over the chart's days (D54): answered correctly (not AGAIN) / answered. */
    private MemoryResponse memory(Long userId, LocalDate today) {
        long answers = 0;
        long correct = 0;
        for (AnswerCountResponse c :
                srsService.answerCountsSince(userId, today.minusDays(SKILL_CHART_DAYS - 1L))) {
            answers += c.answers();
            correct += c.correct();
        }
        return new MemoryResponse(
                correct,
                answers,
                answers == 0 ? null : (int) Math.round(correct * 100.0 / answers));
    }

    private List<CourseProgressResponse> courseProgress(Long userId, List<CourseResponse> trees) {
        return trees.stream().map(c -> learningService.getCourseProgress(userId, c.key())).toList();
    }

    /**
     * Seconds studied per local day over the streak's lookback: finished lessons/tests plus time
     * spent answering reviews (D29). A day is in the map only if something was studied.
     */
    private Map<LocalDate, Long> secondsByDay(Long userId, LocalDate today) {
        LocalDate from = today.minusDays(StreakCalculator.MAX_LOOKBACK_DAYS);
        Map<LocalDate, Long> seconds = new HashMap<>();
        for (Object[] row : activityRepository.sumSecondsByDaySince(userId, from)) {
            seconds.merge((LocalDate) row[0], ((Number) row[1]).longValue(), Long::sum);
        }
        srsService
                .reviewMillisByDaySince(userId, from)
                .forEach((day, ms) -> seconds.merge(day, ms / 1000, Long::sum));
        return seconds;
    }

    private static StreakResponse streak(Map<LocalDate, Long> seconds, LocalDate today) {
        Streak s = StreakCalculator.compute(seconds.keySet(), today);
        return new StreakResponse(s.current(), s.studiedToday(), s.freezeUsedThisWeek());
    }

    private static int minutes(Long seconds) {
        return seconds == null ? 0 : (int) Math.round(seconds / 60.0);
    }

    private static List<ItemCountResponse> itemCounts(List<CardSummaryResponse> cards) {
        List<ItemCountResponse> counts = new ArrayList<>();
        for (CardTarget target : CardTarget.values()) {
            Map<Mastery, Integer> byMastery = new EnumMap<>(Mastery.class);
            for (Mastery m : List.of(Mastery.LEARNING, Mastery.FAMILIAR, Mastery.MASTERED)) {
                byMastery.put(m, 0);
            }
            cards.stream()
                    .filter(c -> c.target() == target)
                    .forEach(c ->
                            byMastery.merge(
                                    MasteryRule.of(c.state(), c.intervalDays()), 1, Integer::sum));
            counts.add(new ItemCountResponse(target, byMastery));
        }
        return counts;
    }
}
