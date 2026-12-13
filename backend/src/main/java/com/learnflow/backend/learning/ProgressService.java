package com.learnflow.backend.learning;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.LessonSummaryResponse;
import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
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
import com.learnflow.backend.learning.dto.response.ProgressResponse.SkillScoreResponse;
import com.learnflow.backend.learning.dto.response.StreakResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse.StepResponse;
import com.learnflow.backend.learning.engine.MasteryRule;
import com.learnflow.backend.learning.engine.SkillScorer;
import com.learnflow.backend.learning.engine.SkillScorer.Score;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import com.learnflow.backend.learning.engine.StreakCalculator;
import com.learnflow.backend.learning.engine.StreakCalculator.Streak;
import com.learnflow.backend.learning.engine.TodayPlanner;
import com.learnflow.backend.learning.engine.TodayPlanner.DoneLesson;
import com.learnflow.backend.learning.engine.TodayPlanner.NextLesson;
import com.learnflow.backend.learning.engine.TodayPlanner.Step;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.dto.response.AnswerCountResponse;
import com.learnflow.backend.srs.dto.response.CardSummaryResponse;
import java.time.LocalDate;
import java.util.ArrayList;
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

    /** Days of skill scores on the progress screen (D49). */
    static final int SKILL_CHART_DAYS = 30;

    /** Days of skill scores that pick today's practice skill (D52). */
    static final int WEAKEST_SKILL_DAYS = 14;

    private final ActivityLogRepository activityRepository;
    private final LearningService learningService;
    private final CurriculumService curriculumService;
    private final SrsService srsService;
    private final AccountService accountService;
    private final SkillService skillService;

    public ProgressService(
            ActivityLogRepository activityRepository,
            LearningService learningService,
            CurriculumService curriculumService,
            SrsService srsService,
            AccountService accountService,
            SkillService skillService) {
        this.skillService = skillService;
        this.activityRepository = activityRepository;
        this.learningService = learningService;
        this.curriculumService = curriculumService;
        this.srsService = srsService;
        this.accountService = accountService;
    }

    public TodayResponse today(Long userId) {
        LocalDate today = accountService.today(userId);
        ProfileResponse profile = accountService.getProfile(userId);
        List<CourseResponse> trees = curriculumService.listCourses();
        List<CourseProgressResponse> courses = courseProgress(userId, trees);
        Map<Long, LessonSummaryResponse> lessonsById =
                trees.stream()
                        .flatMap(c -> c.units().stream())
                        .flatMap(u -> u.lessons().stream())
                        .collect(Collectors.toMap(LessonSummaryResponse::id, Function.identity()));
        Map<String, String> titles =
                lessonsById.values().stream()
                        .collect(
                                Collectors.toMap(
                                        LessonSummaryResponse::key, LessonSummaryResponse::title));

        // D32: the course being learned is the first one with a lesson still open.
        CourseProgressResponse current =
                courses.stream().filter(c -> c.nextLessonKey() != null).findFirst().orElse(null);
        NextLesson next =
                current == null
                        ? null
                        : new NextLesson(
                                current.nextLessonKey(), titles.get(current.nextLessonKey()));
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
        List<Step> steps =
                TodayPlanner.plan(
                        new TodayPlanner.Input(
                                profile.dailyMinutes(),
                                srsService.dueCount(userId),
                                srsService.reviewsOn(userId, today),
                                doneToday,
                                next,
                                srsService.newCardsToday(userId) >= profile.dailyNewItems(),
                                leveledLessonDone(trees, courses),
                                SkillScorer.weakest(skillScores(userId, today, WEAKEST_SKILL_DAYS)),
                                skillService.practisedOn(userId, today)));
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
                                        s.skill()))
                        .toList(),
                steps.stream().allMatch(Step::done));
    }

    public ProgressResponse progress(Long userId) {
        LocalDate today = accountService.today(userId);
        ProfileResponse profile = accountService.getProfile(userId);
        List<CourseProgressResponse> courses =
                courseProgress(userId, curriculumService.listCourses());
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
                skillScores(userId, today, SKILL_CHART_DAYS).values().stream()
                        .map(s -> new SkillScoreResponse(s.skill(), s.score(), s.count()))
                        .toList());
    }

    /** Skill scores over the last {@code days} local days, today included. */
    private Map<Skill, Score> skillScores(Long userId, LocalDate today, int days) {
        LocalDate from = today.minusDays(days - 1L);
        Map<QuestionType, Total> reviews = new EnumMap<>(QuestionType.class);
        for (AnswerCountResponse c : srsService.answerCountsSince(userId, from)) {
            reviews.put(c.questionType(), SkillScorer.reviews(c.answers(), c.correct()));
        }
        return SkillScorer.scores(skillService.totalsSince(userId, from), reviews);
    }

    /**
     * Whether a lesson of a leveled course (N5, not Kana) is done: practice needs sentences from
     * done lessons (D52).
     */
    private static boolean leveledLessonDone(
            List<CourseResponse> trees, List<CourseProgressResponse> courses) {
        Set<String> leveled =
                trees.stream()
                        .filter(c -> c.level() != null)
                        .map(CourseResponse::key)
                        .collect(Collectors.toSet());
        return courses.stream()
                .filter(c -> leveled.contains(c.key()))
                .flatMap(c -> c.units().stream())
                .flatMap(u -> u.lessons().stream())
                .anyMatch(l -> l.state().isDone());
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
