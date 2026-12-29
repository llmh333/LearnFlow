package com.learnflow.backend.practice;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse.LineResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.SkillService;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest.Attempt;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolDialogueResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolKanaResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolSentenceResponse;
import com.learnflow.backend.learning.engine.SkillScorer;
import com.learnflow.backend.learning.engine.SkillScorer.Score;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.mistake.MistakeService.Targets;
import com.learnflow.backend.practice.domain.PracticeSource;
import com.learnflow.backend.practice.dto.request.PracticeSessionRequest;
import com.learnflow.backend.practice.dto.response.DialogueResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse.SkillCardResponse;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import com.learnflow.backend.practice.engine.PracticePicker;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The practice page, sessions and role-play (D52–D58), built from what done lessons teach. Reads
 * curriculum and learning through their Services and stores nothing of its own: attempts and
 * practice time are recorded by learning.
 */
@Service
@Transactional(readOnly = true)
public class PracticeService {

    /** Days of scores on the practice page, as on the progress screen (D54). */
    static final int SCORE_DAYS = 30;

    /** Days of scores that pick the suggested skill, as on Today (D52). */
    static final int SUGGESTION_DAYS = 14;

    private final LearningService learningService;
    private final SkillService skillService;
    private final MistakeService mistakeService;
    private final AccountService accountService;

    public PracticeService(
            LearningService learningService,
            SkillService skillService,
            MistakeService mistakeService,
            AccountService accountService) {
        this.learningService = learningService;
        this.skillService = skillService;
        this.mistakeService = mistakeService;
        this.accountService = accountService;
    }

    /** The practice page (D53). */
    public PracticeOverviewResponse overview(Long userId) {
        LocalDate today = accountService.today(userId);
        PracticePoolResponse pool = learningService.practicePool(userId);
        Set<Skill> open = pool.openSkills();
        Map<Skill, Score> scores = skillService.scores(userId, today, SCORE_DAYS);
        // D61: open mistakes of the mistake book.
        Map<Skill, Integer> mistakes = mistakeService.openCounts(userId);
        Skill suggested =
                SkillScorer.weakest(skillService.scores(userId, today, SUGGESTION_DAYS), open);
        List<SkillCardResponse> cards = new ArrayList<>();
        for (Skill skill : Skill.values()) {
            Score score = scores.get(skill);
            cards.add(
                    new SkillCardResponse(
                            skill,
                            score.score(),
                            score.count(),
                            open.contains(skill),
                            mistakes.getOrDefault(skill, 0),
                            skill == suggested));
        }
        return new PracticeOverviewResponse(cards, pool.units(), pool.dialogues().size());
    }

    /**
     * A session of one skill (D55): {@code size} 5, 10 or 20 (default 10); {@code source} MIXED
     * (default), UNIT with {@code unit}, or MISTAKES. 400 with {@code errors.size}, {@code
     * errors.source} or {@code errors.unit} for a bad parameter.
     */
    public PracticeResponse session(
            Long userId, Skill skill, Integer size, String source, String unit) {
        int count = size == null ? PracticePicker.DEFAULT_SIZE : size;
        if (!PracticePicker.SIZES.contains(count)) {
            throw new BadRequestException("size", "Size must be one of " + PracticePicker.SIZES);
        }
        PracticeSource from = parseSource(source);
        PracticePoolResponse pool = learningService.practicePool(userId);

        Predicate<String> inUnit = unitKey -> true;
        if (from == PracticeSource.UNIT) {
            if (unit == null || unit.isBlank()) {
                throw new BadRequestException("unit", "Choose a unit to practise");
            }
            if (pool.units().stream().noneMatch(u -> u.key().equals(unit))) {
                throw new BadRequestException("unit", "Not a unit with done lessons: " + unit);
            }
            inUnit = unit::equals;
        }
        Targets mistakes =
                from == PracticeSource.MISTAKES ? mistakeService.openTargets(userId, skill) : null;

        Predicate<String> unitFilter = inUnit;
        Map<Long, SentenceItemResponse> sentences =
                byId(
                        pool.sentences().stream()
                                .filter(s -> unitFilter.test(s.unitKey()))
                                .map(PoolSentenceResponse::sentence)
                                // Single words come back only as mistakes, or they would take the
                                // place of the kana (D114).
                                .filter(s ->
                                        mistakes == null
                                                ? !s.isWord()
                                                : mistakes.sentenceIds().contains(s.id()))
                                .toList(),
                        SentenceItemResponse::id);
        if (!sentences.isEmpty()) {
            List<Long> ids = List.copyOf(sentences.keySet());
            List<Long> picked =
                    PracticePicker.pick(
                            ids, skillService.sentenceTotals(userId, skill, ids), count);
            return new PracticeResponse(
                    skill, from, picked.stream().map(sentences::get).toList(), List.of());
        }
        // D56: kana when there are no sentences to practise; speaking needs sentences.
        if (skill != Skill.SPEAKING) {
            Map<Long, KanaResponse> kana =
                    byId(
                            pool.kana().stream()
                                    .filter(k -> unitFilter.test(k.unitKey()))
                                    .map(PoolKanaResponse::kana)
                                    .filter(k ->
                                            mistakes == null || mistakes.kanaIds().contains(k.id()))
                                    .toList(),
                            KanaResponse::id);
            List<Long> ids = List.copyOf(kana.keySet());
            List<Long> picked =
                    PracticePicker.pick(ids, skillService.kanaTotals(userId, skill, ids), count);
            return new PracticeResponse(
                    skill, from, List.of(), picked.stream().map(kana::get).toList());
        }
        return new PracticeResponse(skill, from, List.of(), List.of());
    }

    /** Dialogues of done lessons to role-play (D57), in course order. */
    public List<DialogueResponse> dialogues(Long userId) {
        List<PoolDialogueResponse> dialogues = learningService.practicePool(userId).dialogues();
        List<Long> sentenceIds =
                dialogues.stream()
                        .flatMap(d -> d.passage().lines().stream())
                        .map(l -> l.sentence().id())
                        .distinct()
                        .toList();
        Map<Long, Integer> best = skillService.bestScores(userId, Skill.SPEAKING, sentenceIds);
        return dialogues.stream()
                .map(d -> {
                    List<Integer> scores =
                            d.passage().lines().stream()
                                    .map(LineResponse::sentence)
                                    .map(s -> best.get(s.id()))
                                    .filter(Objects::nonNull)
                                    .toList();
                    Integer bestScore =
                            scores.isEmpty()
                                    ? null
                                    : (int)
                                            Math.round(
                                                    scores.stream()
                                                            .mapToInt(Integer::intValue)
                                                            .average()
                                                            .orElse(0));
                    return new DialogueResponse(
                            d.lessonKey(), d.lessonTitle(), d.passage(), bestScore);
                })
                .toList();
    }

    /** Records a practice session or role-play (D58): its attempts and its time. */
    @Transactional
    public void finish(Long userId, PracticeSessionRequest request) {
        skillService.record(
                userId,
                request.attempts().stream()
                        .map(a ->
                                new Attempt(a.skill(), null, a.sentenceId(), a.kanaId(), a.score()))
                        .toList());
        learningService.recordPractice(userId, request.durationSeconds());
    }

    private static PracticeSource parseSource(String source) {
        if (source == null || source.isBlank()) {
            return PracticeSource.MIXED;
        }
        try {
            return PracticeSource.valueOf(source.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(
                    "source", "Source must be one of " + Arrays.toString(PracticeSource.values()));
        }
    }

    private static <T> Map<Long, T> byId(List<T> items, Function<T, Long> id) {
        return items.stream()
                .collect(
                        Collectors.toMap(id, Function.identity(), (a, b) -> a, LinkedHashMap::new));
    }
}
