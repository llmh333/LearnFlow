package com.learnflow.backend.learning;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.billing.BillingService;
import com.learnflow.backend.billing.BillingService.CourseLimit;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.ConflictException;
import com.learnflow.backend.common.error.ForbiddenException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.domain.PassageKind;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.LessonSummaryResponse;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.UnitResponse;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.curriculum.dto.response.UnitTaskResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.learning.domain.ActivityLog;
import com.learnflow.backend.learning.domain.ActivityType;
import com.learnflow.backend.learning.domain.LessonProgress;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.learning.domain.LessonStatus;
import com.learnflow.backend.learning.dto.response.CompleteLessonResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.LessonProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseProgressResponse.UnitProgressResponse;
import com.learnflow.backend.learning.dto.response.CourseTestResponse;
import com.learnflow.backend.learning.dto.response.KanaProgressResponse;
import com.learnflow.backend.learning.dto.response.LessonResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolDialogueResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolKanaResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolSentenceResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.UnitOptionResponse;
import com.learnflow.backend.learning.dto.response.TestOutResponse;
import com.learnflow.backend.learning.dto.response.UnitTestResponse;
import com.learnflow.backend.learning.engine.LessonUnlocker;
import com.learnflow.backend.learning.engine.MasteryRule;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.dto.response.CardStatusResponse;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The user's way through a course: lesson states, completing lessons, tests and the kana chart. */
@Service
@Transactional
public class LearningService {

    /** Minimum placement-test score to skip a unit. */
    public static final int TEST_OUT_PASS_SCORE = 80;

    /** Enough for every ability to have questions, few enough to load at once. */
    private static final int COURSE_TEST_LESSONS_PER_UNIT = 2;

    private final LessonProgressRepository progressRepository;
    private final ActivityLogRepository activityRepository;
    private final CurriculumService curriculumService;
    private final SrsService srsService;
    private final AccountService accountService;
    private final BillingService billingService;
    private final Clock clock;
    private final Random random;

    public LearningService(
            LessonProgressRepository progressRepository,
            ActivityLogRepository activityRepository,
            CurriculumService curriculumService,
            SrsService srsService,
            AccountService accountService,
            BillingService billingService,
            Clock clock,
            Random random) {
        this.progressRepository = progressRepository;
        this.activityRepository = activityRepository;
        this.curriculumService = curriculumService;
        this.srsService = srsService;
        this.accountService = accountService;
        this.billingService = billingService;
        this.clock = clock;
        this.random = random;
    }

    @Transactional(readOnly = true)
    public CourseProgressResponse getCourseProgress(Long userId, String courseKey) {
        return toProgress(load(userId, curriculumService.getCourse(courseKey)));
    }

    /**
     * What done lessons teach that practice can use (D55–D57): their sentences (lesson sentences,
     * grammar examples, passage lines), kana and dialogues, in course order.
     */
    // shortcut: loads every done lesson's content per request; fine for N5–N4 (≈100 lessons),
    // cache lesson content when the course tree grows.
    @Transactional(readOnly = true)
    public PracticePoolResponse practicePool(Long userId) {
        List<UnitOptionResponse> units = new ArrayList<>();
        List<PoolSentenceResponse> sentences = new ArrayList<>();
        List<PoolKanaResponse> kana = new ArrayList<>();
        List<PoolDialogueResponse> dialogues = new ArrayList<>();
        Set<Long> seenSentences = new HashSet<>();
        Set<Long> seenKana = new HashSet<>();
        String language = accountService.studyLanguage(userId);
        for (CourseResponse tree : curriculumService.listCourses(language)) {
            CourseProgressResponse course = getCourseProgress(userId, tree.key());
            for (UnitProgressResponse unit : course.units()) {
                boolean used = false;
                for (LessonProgressResponse done :
                        unit.lessons().stream().filter(l -> l.state().isDone()).toList()) {
                    LessonContentResponse lesson = curriculumService.getLessonContent(done.key());
                    for (SentenceItemResponse s : lessonSentences(lesson)) {
                        if (seenSentences.add(s.id())) {
                            sentences.add(new PoolSentenceResponse(unit.key(), s));
                            used = true;
                        }
                    }
                    for (KanaResponse k : lesson.kana()) {
                        if (seenKana.add(k.id())) {
                            kana.add(new PoolKanaResponse(unit.key(), k));
                            used = true;
                        }
                    }
                    PassageResponse passage = lesson.passage();
                    if (passage != null && passage.kind() == PassageKind.DIALOGUE) {
                        dialogues.add(
                                new PoolDialogueResponse(lesson.key(), lesson.title(), passage));
                    }
                }
                if (used) {
                    units.add(new UnitOptionResponse(unit.key(), unit.title(), course.title()));
                }
            }
        }
        return new PracticePoolResponse(units, sentences, kana, dialogues);
    }

    /**
     * Where the learner stands in one language (D65): the level of the course being learned and its
     * current unit. Both are null before any course of the language exists; once no lesson is open,
     * the last unit the learner reached.
     */
    public record Position(String level, String unitKey, String unitTitle) {}

    /** A unit whose lessons are all done (D67), with what it teaches. */
    public record DoneUnit(
            String key,
            String title,
            List<WordItemResponse> words,
            List<GrammarItemResponse> grammar) {}

    @Transactional(readOnly = true)
    public Position position(Long userId, String language) {
        Position last = new Position(null, null, null);
        for (CourseResponse tree : curriculumService.listCourses(language)) {
            CourseProgressResponse course = getCourseProgress(userId, tree.key());
            for (UnitProgressResponse unit : course.units()) {
                if (unit.lessons().stream().anyMatch(l -> l.state() == LessonState.PRO)) {
                    break;
                }
                last = new Position(tree.level(), unit.key(), unit.title());
                boolean current =
                        unit.lessons().stream()
                                .anyMatch(l -> l.key().equals(course.nextLessonKey()));
                if (current) {
                    return last;
                }
            }
        }
        return last;
    }

    /** A unit whose words and grammar are learned; 400 when it is unknown or not there yet. */
    @Transactional(readOnly = true)
    public DoneUnit doneUnit(Long userId, String unitKey) {
        for (CourseResponse tree : curriculumService.listCourses()) {
            for (UnitProgressResponse unit : getCourseProgress(userId, tree.key()).units()) {
                if (!unit.key().equals(unitKey)) {
                    continue;
                }
                List<WordItemResponse> words = new ArrayList<>();
                List<GrammarItemResponse> grammar = new ArrayList<>();
                for (LessonProgressResponse lesson : unit.lessons()) {
                    LessonContentResponse content =
                            curriculumService.getLessonContent(lesson.key());
                    // A lesson of characters only adds nothing to talk about, so it does not hold
                    // back a unit whose words and grammar are all learned.
                    boolean charactersOnly =
                            content.kana().isEmpty()
                                    && content.words().isEmpty()
                                    && content.grammar().isEmpty();
                    if (!lesson.state().isDone() && !charactersOnly) {
                        throw new BadRequestException("unitKey", "Unit not finished yet");
                    }
                    words.addAll(content.words());
                    grammar.addAll(content.grammar());
                }
                return new DoneUnit(unit.key(), unit.title(), words, grammar);
            }
        }
        throw new BadRequestException("unitKey", "Unknown unit");
    }

    /** Records the time of a practice session (D58) toward minutes studied and the streak. */
    public void recordPractice(Long userId, Integer durationSeconds) {
        logActivity(userId, ActivityType.PRACTICE, null, null, durationSeconds, Instant.now(clock));
    }

    private static List<SentenceItemResponse> lessonSentences(LessonContentResponse lesson) {
        List<SentenceItemResponse> all = new ArrayList<>(lesson.sentences());
        for (GrammarItemResponse g : lesson.grammar()) {
            all.addAll(g.examples());
        }
        if (lesson.passage() != null) {
            lesson.passage().lines().forEach(l -> all.add(l.sentence()));
        }
        return all;
    }

    /** An open lesson; 409 while it is locked, 403 when it needs Pro. */
    @Transactional(readOnly = true)
    public LessonResponse getLesson(Long userId, String lessonKey) {
        LessonContentResponse lesson = curriculumService.getLessonContent(lessonKey);
        LessonState state = openState(userId, lesson);
        return new LessonResponse(
                lesson.key(),
                lesson.title(),
                lesson.unitKey(),
                lesson.courseKey(),
                state,
                lesson.kana(),
                lesson.words(),
                lesson.characters(),
                lesson.grammar(),
                lesson.sentences(),
                lesson.passage(),
                srsService.grammarQuestions(lesson.grammar()));
    }

    /**
     * Marks the lesson completed and creates review cards for what it teaches. A new completion is
     * refused (409) once the user reached their daily new-item limit; repeating a done lesson only
     * keeps the best score.
     */
    public CompleteLessonResponse completeLesson(
            Long userId, String lessonKey, int score, Integer durationSeconds) {
        LessonContentResponse lesson = curriculumService.getLessonContent(lessonKey);
        LessonState state = openState(userId, lesson);
        Instant now = Instant.now(clock);
        int newCards = 0;
        if (!state.isDone()) {
            int limit = accountService.getProfile(userId).dailyNewItems();
            // A review or an assessment adds nothing to the reviews, so the limit does not hold it.
            boolean teaches =
                    !(lesson.kana().isEmpty()
                            && lesson.words().isEmpty()
                            && lesson.characters().isEmpty()
                            && lesson.grammar().isEmpty());
            if (teaches && srsService.newCardsToday(userId) >= limit) {
                throw new ConflictException(
                        "Daily new-item limit reached (" + limit + "); come back tomorrow");
            }
            newCards = createCards(userId, lesson, false);
        }
        LessonProgress progress = findOrStart(userId, lesson.id(), now);
        progress.complete(score, now);
        progressRepository.save(progress);
        CourseResponse courseTree = curriculumService.getCourse(lesson.courseKey());
        logActivity(
                userId, ActivityType.LESSON, lesson.id(), courseTree.id(), durationSeconds, now);
        CourseProgressResponse course = toProgress(load(userId, courseTree));
        return new CompleteLessonResponse(
                lesson.key(),
                LessonState.valueOf(progress.getStatus().name()),
                progress.getScore(),
                newCards,
                course.nextLessonKey());
    }

    /**
     * What the unit teaches, for its placement test (D113); 409 unless the unit can be tested out,
     * 403 when it needs Pro.
     */
    @Transactional(readOnly = true)
    public UnitTestResponse getUnitTest(Long userId, String courseKey, String unitKey) {
        Loaded loaded = load(userId, curriculumService.getCourse(courseKey));
        UnitResponse unit = testableUnit(loaded, unitKey);
        List<LessonContentResponse> lessons =
                unit.lessons().stream()
                        .map(l -> curriculumService.getLessonContent(l.key()))
                        .toList();
        return new UnitTestResponse(
                courseKey,
                unitKey,
                unit.title(),
                TEST_OUT_PASS_SCORE,
                lessons,
                srsService.grammarQuestions(
                        lessons.stream().flatMap(l -> l.grammar().stream()).toList()));
    }

    /** The task closing a unit (D115); 409 until every lesson of the unit is done. */
    @Transactional(readOnly = true)
    public UnitTaskResponse getUnitTask(Long userId, String courseKey, String unitKey) {
        Loaded loaded = load(userId, curriculumService.getCourse(courseKey));
        UnitResponse unit = findUnit(loaded, unitKey);
        if (!unit.lessons().stream().allMatch(l -> loaded.states().get(l.id()).isDone())) {
            throw new ConflictException("Unit not finished yet: " + unitKey);
        }
        return curriculumService.getUnitTask(unitKey);
    }

    /**
     * Skips every lesson of a unit after a passed placement test. Its items get cards that start in
     * review, so they come back soon to confirm. Not counted against the daily new-item limit.
     */
    public TestOutResponse testOutUnit(
            Long userId, String courseKey, String unitKey, int score, Integer durationSeconds) {
        Loaded loaded = load(userId, curriculumService.getCourse(courseKey));
        UnitResponse unit = testableUnit(loaded, unitKey);
        return testOut(userId, loaded, unit.lessons(), score, durationSeconds);
    }

    /**
     * What a whole-course placement test (D32, D114) asks about: up to {@link
     * #COURSE_TEST_LESSONS_PER_UNIT} unfinished lessons of each unit, drawn anew each time.
     */
    @Transactional(readOnly = true)
    public CourseTestResponse getCourseTest(Long userId, String courseKey) {
        Loaded loaded = load(userId, curriculumService.getCourse(courseKey));
        Set<Long> unfinished =
                unfinishedLessons(loaded).stream()
                        .map(LessonSummaryResponse::id)
                        .collect(Collectors.toSet());
        List<LessonContentResponse> lessons =
                loaded.course().units().stream()
                        .flatMap(u -> {
                            List<LessonSummaryResponse> left =
                                    new ArrayList<>(
                                            u.lessons().stream()
                                                    .filter(l -> unfinished.contains(l.id()))
                                                    // A closing assessment (D123) stays unseen.
                                                    .filter(l -> l.itemCount() > 0)
                                                    .toList());
                            Collections.shuffle(left, random);
                            return left.stream().limit(COURSE_TEST_LESSONS_PER_UNIT);
                        })
                        .map(l -> curriculumService.getLessonContent(l.key()))
                        .toList();
        return new CourseTestResponse(
                courseKey,
                loaded.course().title(),
                TEST_OUT_PASS_SCORE,
                lessons,
                srsService.grammarQuestions(
                        lessons.stream().flatMap(l -> l.grammar().stream()).toList()));
    }

    /**
     * Skips every unfinished lesson of a course after a passed placement test (D32), and of the
     * courses before it, or Today would send the learner back there (D124).
     */
    public TestOutResponse testOutCourse(
            Long userId, String courseKey, int score, Integer durationSeconds) {
        Loaded loaded = load(userId, curriculumService.getCourse(courseKey));
        TestOutResponse result =
                testOut(userId, loaded, unfinishedLessons(loaded), score, durationSeconds);
        if (result.passed()) {
            curriculumService.listCourses(loaded.course().language()).stream()
                    .takeWhile(c -> !c.key().equals(courseKey))
                    .forEach(earlier -> skipWithoutCards(userId, earlier, score));
        }
        return result;
    }

    /** The test did not ask about these lessons one by one, so they add nothing to the reviews. */
    private void skipWithoutCards(Long userId, CourseResponse course, int score) {
        Instant now = Instant.now(clock);
        Loaded loaded = load(userId, course);
        course.units().stream()
                .flatMap(u -> u.lessons().stream())
                .filter(l -> loaded.canStudy(l.id()))
                .forEach(l -> {
                    LessonProgress progress = findOrStart(userId, l.id(), now);
                    progress.testOut(score, now);
                    progressRepository.save(progress);
                });
    }

    /**
     * Lessons of the course not completed or tested out yet that the learner's plan allows; when
     * there are none, 403 if the rest needs Pro, else 409.
     */
    private static List<LessonSummaryResponse> unfinishedLessons(Loaded loaded) {
        List<LessonSummaryResponse> left =
                loaded.course().units().stream()
                        .flatMap(u -> u.lessons().stream())
                        .filter(l -> loaded.canStudy(l.id()))
                        .toList();
        if (left.isEmpty()) {
            if (loaded.states().containsValue(LessonState.PRO)) {
                throw needsPro(loaded.course().key());
            }
            throw new ConflictException("Course already done: " + loaded.course().key());
        }
        return left;
    }

    private TestOutResponse testOut(
            Long userId,
            Loaded loaded,
            List<LessonSummaryResponse> lessons,
            int score,
            Integer durationSeconds) {
        Instant now = Instant.now(clock);
        // A failed test still took time: it counts as studying (D29).
        logActivity(
                userId, ActivityType.TEST_OUT, null, loaded.course().id(), durationSeconds, now);
        if (score < TEST_OUT_PASS_SCORE) {
            return new TestOutResponse(
                    false, TEST_OUT_PASS_SCORE, List.of(), toProgress(loaded).nextLessonKey());
        }
        List<String> skipped = new ArrayList<>();
        for (LessonSummaryResponse summary : lessons) {
            if (loaded.states().get(summary.id()).isDone()) {
                continue;
            }
            LessonContentResponse lesson = curriculumService.getLessonContent(summary.key());
            createCards(userId, lesson, true);
            LessonProgress progress = findOrStart(userId, lesson.id(), now);
            progress.testOut(score, now);
            progressRepository.save(progress);
            skipped.add(lesson.key());
        }
        return new TestOutResponse(
                true,
                TEST_OUT_PASS_SCORE,
                skipped,
                toProgress(load(userId, loaded.course())).nextLessonKey());
    }

    /** Every kana of one script with how well the user knows it. */
    @Transactional(readOnly = true)
    public List<KanaProgressResponse> kanaChart(Long userId, KanaScript script) {
        List<KanaResponse> kana = curriculumService.listKana(script);
        Map<Long, CardStatusResponse> cards =
                srsService
                        .cardStatuses(
                                userId,
                                CardTarget.KANA,
                                kana.stream().map(KanaResponse::id).toList())
                        .stream()
                        .collect(
                                Collectors.toMap(
                                        CardStatusResponse::targetId, Function.identity()));
        return kana.stream()
                .map(k -> {
                    CardStatusResponse card = cards.get(k.id());
                    return new KanaProgressResponse(
                            k,
                            card == null
                                    ? MasteryRule.of(null, 0)
                                    : MasteryRule.of(card.state(), card.intervalDays()));
                })
                .toList();
    }

    private void logActivity(
            Long userId,
            ActivityType type,
            Long lessonId,
            Long courseId,
            Integer durationSeconds,
            Instant now) {
        activityRepository.save(
                new ActivityLog(
                        userId,
                        now,
                        accountService.today(userId),
                        type,
                        lessonId,
                        courseId,
                        durationSeconds));
    }

    private LessonState openState(Long userId, LessonContentResponse lesson) {
        LessonState state =
                load(userId, curriculumService.getCourse(lesson.courseKey()))
                        .states()
                        .get(lesson.id());
        if (state == LessonState.PRO) {
            throw needsPro(lesson.key());
        }
        if (state == LessonState.LOCKED) {
            throw new ConflictException("Lesson is locked: " + lesson.key());
        }
        return state;
    }

    private LessonProgress findOrStart(Long userId, Long lessonId, Instant now) {
        return progressRepository
                .findByUserIdAndLessonId(userId, lessonId)
                .orElseGet(() -> new LessonProgress(userId, lessonId, now));
    }

    /** Kana, words, kanji (D24) and grammar points (D63) become cards; sentences do not. */
    private int createCards(Long userId, LessonContentResponse lesson, boolean alreadyKnown) {
        String language = curriculumService.languageOfKey(lesson.key());
        return srsService.createCards(
                        userId,
                        language,
                        CardTarget.KANA,
                        lesson.kana().stream().map(KanaResponse::id).toList(),
                        alreadyKnown)
                + srsService.createCards(
                        userId,
                        language,
                        CardTarget.WORD,
                        lesson.words().stream().map(WordItemResponse::id).toList(),
                        alreadyKnown)
                + srsService.createCards(
                        userId,
                        language,
                        CardTarget.HAN_CHARACTER,
                        lesson.characters().stream().map(HanCharacterItemResponse::id).toList(),
                        alreadyKnown)
                + srsService.createCards(
                        userId,
                        language,
                        CardTarget.GRAMMAR_POINT,
                        lesson.grammar().stream().map(GrammarItemResponse::id).toList(),
                        alreadyKnown);
    }

    private record Loaded(
            CourseResponse course,
            Map<Long, LessonState> states,
            Map<Long, LessonProgress> progress) {

        /** Not done, and on the learner's plan. */
        boolean canStudy(Long lessonId) {
            LessonState state = states.get(lessonId);
            return !state.isDone() && state != LessonState.PRO;
        }
    }

    /** Whether some of the course is still closed to the learner without Pro (D125). */
    @Transactional(readOnly = true)
    public boolean needsPro(Long userId, String courseKey) {
        return load(userId, curriculumService.getCourse(courseKey))
                .states()
                .containsValue(LessonState.PRO);
    }

    private static ForbiddenException needsPro(String key) {
        return new ForbiddenException("Part of the Pro plan: " + key);
    }

    private Loaded load(Long userId, CourseResponse course) {
        List<Long> lessonIds =
                course.units().stream()
                        .flatMap(u -> u.lessons().stream())
                        .map(LessonSummaryResponse::id)
                        .toList();
        Map<Long, LessonProgress> progress =
                progressRepository.findByUserIdAndLessonIdIn(userId, lessonIds).stream()
                        .collect(
                                Collectors.toMap(LessonProgress::getLessonId, Function.identity()));
        Map<Long, LessonStatus> statuses =
                progress.values().stream()
                        .collect(
                                Collectors.toMap(
                                        LessonProgress::getLessonId, LessonProgress::getStatus));
        Map<Long, LessonState> states = LessonUnlocker.states(lessonIds, statuses);
        billingService
                .courseLimit(userId, course.key())
                .filter(limit -> !keepsCourseFree(limit, progress.values()))
                .ifPresent(limit ->
                        course.units().stream()
                                .skip(limit.freeUnits())
                                .flatMap(u -> u.lessons().stream())
                                .filter(l -> !states.get(l.id()).isDone())
                                .forEach(l -> states.put(l.id(), LessonState.PRO)));
        return new Loaded(course, states, progress);
    }

    /** Who studied enough of the course before the sale opened keeps it (D109, D125). */
    private static boolean keepsCourseFree(CourseLimit limit, Collection<LessonProgress> progress) {
        return limit.saleStart() != null
                && progress.stream()
                                .map(LessonProgress::getCompletedAt)
                                .filter(done -> done != null && done.isBefore(limit.saleStart()))
                                .count()
                        >= limit.keepFreeLessons();
    }

    private static UnitResponse findUnit(Loaded loaded, String unitKey) {
        return loaded.course().units().stream()
                .filter(u -> u.key().equals(unitKey))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Unit not found: " + unitKey));
    }

    private static UnitResponse testableUnit(Loaded loaded, String unitKey) {
        UnitResponse unit = findUnit(loaded, unitKey);
        if (unit.lessons().stream().anyMatch(l -> loaded.states().get(l.id()) == LessonState.PRO)) {
            throw needsPro(unitKey);
        }
        if (!canTestOut(unit, loaded.states())) {
            throw new ConflictException("Unit is locked or already done: " + unitKey);
        }
        return unit;
    }

    private static boolean canTestOut(UnitResponse unit, Map<Long, LessonState> states) {
        if (unit.lessons().isEmpty()) {
            return false;
        }
        boolean firstOpen = states.get(unit.lessons().getFirst().id()) != LessonState.LOCKED;
        boolean anyLeft = unit.lessons().stream().anyMatch(l -> !states.get(l.id()).isDone());
        boolean needsPro =
                unit.lessons().stream().anyMatch(l -> states.get(l.id()) == LessonState.PRO);
        return firstOpen && anyLeft && !needsPro;
    }

    private static LessonProgressResponse lessonProgress(
            LessonSummaryResponse lesson, Loaded loaded) {
        LessonProgress progress = loaded.progress().get(lesson.id());
        Integer score =
                progress == null || progress.getScore() == null
                        ? null
                        : progress.getScore().intValue();
        return new LessonProgressResponse(
                lesson.key(),
                lesson.title(),
                lesson.itemCount(),
                loaded.states().get(lesson.id()),
                score);
    }

    private static CourseProgressResponse toProgress(Loaded loaded) {
        CourseResponse course = loaded.course();
        String next =
                loaded.states().entrySet().stream()
                        .filter(e -> e.getValue() == LessonState.AVAILABLE)
                        .map(Map.Entry::getKey)
                        .findFirst()
                        .flatMap(id ->
                                course.units().stream()
                                        .flatMap(u -> u.lessons().stream())
                                        .filter(l -> l.id().equals(id))
                                        .map(LessonSummaryResponse::key)
                                        .findFirst())
                        .orElse(null);
        List<UnitProgressResponse> units =
                course.units().stream()
                        .map(u ->
                                new UnitProgressResponse(
                                        u.key(),
                                        u.title(),
                                        u.description(),
                                        u.canDo(),
                                        canTestOut(u, loaded.states()),
                                        u.lessons().stream()
                                                .map(l -> lessonProgress(l, loaded))
                                                .toList()))
                        .toList();
        return new CourseProgressResponse(
                course.key(), course.title(), course.description(), next, units);
    }
}
