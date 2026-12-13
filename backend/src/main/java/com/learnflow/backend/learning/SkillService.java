package com.learnflow.backend.learning;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.domain.SkillAttempt;
import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest.Attempt;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Skill exercises (D49): records them and averages their scores per skill. */
@Service
@Transactional
public class SkillService {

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

    /**
     * Stores the attempts; 400 with {@code errors.attempts} for an unknown lesson or sentence.
     * Attempts without a lesson are a practice session (D52).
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
        for (Attempt a : attempts) {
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
