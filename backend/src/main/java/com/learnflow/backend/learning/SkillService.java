package com.learnflow.backend.learning;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.domain.SkillAttempt;
import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest.Attempt;
import com.learnflow.backend.learning.engine.SkillScorer;
import com.learnflow.backend.learning.engine.SkillScorer.Score;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Skill exercises (D49): records them, averages their scores per skill and finds mistakes. */
@Service
@Transactional
public class SkillService {

    /** A sentence or kana whose latest score is below this needs practice again (D55). */
    public static final int MISTAKE_BELOW = 50;

    private final SkillAttemptRepository attemptRepository;
    private final CurriculumService curriculumService;
    private final AccountService accountService;
    private final Clock clock;

    public SkillService(
            SkillAttemptRepository attemptRepository,
            CurriculumService curriculumService,
            AccountService accountService,
            Clock clock) {
        this.attemptRepository = attemptRepository;
        this.curriculumService = curriculumService;
        this.accountService = accountService;
        this.clock = clock;
    }

    /** Sentences and kana to practise again, by id (D55). */
    public record Mistakes(Set<Long> sentenceIds, Set<Long> kanaIds) {

        public static final Mistakes NONE = new Mistakes(Set.of(), Set.of());

        public int size() {
            return sentenceIds.size() + kanaIds.size();
        }
    }

    /**
     * Stores the attempts; 400 with {@code errors.attempts} for an unknown lesson, sentence or
     * kana, or an attempt about both a sentence and a kana. Attempts without a lesson are practice
     * (D52).
     */
    public void record(Long userId, List<Attempt> attempts) {
        Map<String, Long> lessonIds =
                curriculumService.lessonIds(
                        attempts.stream()
                                .map(Attempt::lessonKey)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList());
        Set<Long> sentenceIds =
                curriculumService.existingSentenceIds(
                        attempts.stream()
                                .map(Attempt::sentenceId)
                                .filter(Objects::nonNull)
                                .distinct()
                                .toList());
        Set<Long> kanaIds =
                curriculumService
                        .getKana(
                                attempts.stream()
                                        .map(Attempt::kanaId)
                                        .filter(Objects::nonNull)
                                        .distinct()
                                        .toList())
                        .stream()
                        .map(KanaResponse::id)
                        .collect(Collectors.toSet());
        for (Attempt a : attempts) {
            if (a.sentenceId() != null && a.kanaId() != null) {
                throw new BadRequestException(
                        "attempts", "An attempt is about a sentence or a kana, not both");
            }
            if (a.kanaId() != null && !kanaIds.contains(a.kanaId())) {
                throw new BadRequestException("attempts", "Unknown kana: " + a.kanaId());
            }
            if (a.lessonKey() != null && !lessonIds.containsKey(a.lessonKey())) {
                throw new BadRequestException("attempts", "Unknown lesson: " + a.lessonKey());
            }
            if (a.sentenceId() != null && !sentenceIds.contains(a.sentenceId())) {
                throw new BadRequestException("attempts", "Unknown sentence: " + a.sentenceId());
            }
        }
        Instant now = Instant.now(clock);
        LocalDate today = accountService.today(userId);
        attemptRepository.saveAll(
                attempts.stream()
                        .map(a ->
                                new SkillAttempt(
                                        userId,
                                        now,
                                        today,
                                        a.skill(),
                                        a.lessonKey() == null ? null : lessonIds.get(a.lessonKey()),
                                        a.sentenceId(),
                                        a.kanaId(),
                                        a.score()))
                        .toList());
    }

    /** Scored attempts of one skill per sentence; sentences never scored are absent. */
    @Transactional(readOnly = true)
    public Map<Long, Total> sentenceTotals(Long userId, Skill skill, Collection<Long> sentenceIds) {
        Map<Long, Total> totals = new HashMap<>();
        if (sentenceIds.isEmpty()) {
            return totals;
        }
        for (Object[] row : attemptRepository.totalsBySentence(userId, skill, sentenceIds)) {
            totals.put(
                    (Long) row[0],
                    new Total(((Number) row[1]).doubleValue(), ((Number) row[2]).longValue()));
        }
        return totals;
    }

    /** Scored attempts of one skill per kana; kana never scored are absent (D56). */
    @Transactional(readOnly = true)
    public Map<Long, Total> kanaTotals(Long userId, Skill skill, Collection<Long> kanaIds) {
        Map<Long, Total> totals = new HashMap<>();
        if (kanaIds.isEmpty()) {
            return totals;
        }
        for (Object[] row : attemptRepository.totalsByKana(userId, skill, kanaIds)) {
            totals.put(
                    (Long) row[0],
                    new Total(((Number) row[1]).doubleValue(), ((Number) row[2]).longValue()));
        }
        return totals;
    }

    /** Best score of one skill per sentence; sentences never scored are absent (D57). */
    @Transactional(readOnly = true)
    public Map<Long, Integer> bestScores(Long userId, Skill skill, Collection<Long> sentenceIds) {
        Map<Long, Integer> best = new HashMap<>();
        if (sentenceIds.isEmpty()) {
            return best;
        }
        for (Object[] row : attemptRepository.bestBySentence(userId, skill, sentenceIds)) {
            best.put((Long) row[0], ((Number) row[1]).intValue());
        }
        return best;
    }

    /**
     * Per skill, the sentences and kana whose latest scored attempt is below {@link #MISTAKE_BELOW}
     * and was made since {@code from} (D55); skills without any are absent.
     */
    @Transactional(readOnly = true)
    public Map<Skill, Mistakes> mistakesSince(Long userId, LocalDate from) {
        Map<Skill, Set<Long>> sentences = new EnumMap<>(Skill.class);
        Map<Skill, Set<Long>> kana = new EnumMap<>(Skill.class);
        for (Object[] row : attemptRepository.latestBelow(userId, from, MISTAKE_BELOW)) {
            Skill skill = (Skill) row[0];
            if (row[1] != null) {
                sentences.computeIfAbsent(skill, k -> new HashSet<>()).add((Long) row[1]);
            } else {
                kana.computeIfAbsent(skill, k -> new HashSet<>()).add((Long) row[2]);
            }
        }
        Map<Skill, Mistakes> mistakes = new EnumMap<>(Skill.class);
        for (Skill skill : Skill.values()) {
            if (sentences.containsKey(skill) || kana.containsKey(skill)) {
                mistakes.put(
                        skill,
                        new Mistakes(
                                sentences.getOrDefault(skill, Set.of()),
                                kana.getOrDefault(skill, Set.of())));
            }
        }
        return mistakes;
    }

    /** Average exercise score of every skill over the last {@code days} days, today included. */
    @Transactional(readOnly = true)
    public Map<Skill, Score> scores(Long userId, LocalDate today, int days) {
        return SkillScorer.scores(totalsSince(userId, today.minusDays(days - 1L)));
    }

    /** The skill of today's practice session (D52), if one was done on {@code day}. */
    @Transactional(readOnly = true)
    public Skill practisedOn(Long userId, LocalDate day) {
        return attemptRepository
                .findFirstByUserIdAndLocalDateAndLessonIdIsNullOrderByIdDesc(userId, day)
                .map(SkillAttempt::getSkill)
                .orElse(null);
    }

    /**
     * Scored (not skipped) attempts per skill since {@code from}; skills without any are absent.
     */
    @Transactional(readOnly = true)
    public Map<Skill, Total> totalsSince(Long userId, LocalDate from) {
        Map<Skill, Total> totals = new EnumMap<>(Skill.class);
        for (Object[] row : attemptRepository.averageBySkillSince(userId, from)) {
            long count = ((Number) row[2]).longValue();
            totals.put((Skill) row[0], new Total(((Number) row[1]).doubleValue() * count, count));
        }
        return totals;
    }
}
