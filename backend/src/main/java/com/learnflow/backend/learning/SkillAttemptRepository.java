package com.learnflow.backend.learning;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.domain.SkillAttempt;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SkillAttemptRepository extends JpaRepository<SkillAttempt, Long> {

    /** [skill, average score, attempts] of scored (not skipped) attempts since {@code from}. */
    @Query(
            "select a.skill, avg(a.score), count(a) from SkillAttempt a where a.userId = :userId"
                    + " and a.localDate >= :from and a.skipped = false group by a.skill")
    List<Object[]> averageBySkillSince(Long userId, LocalDate from);

    /** [sentence id, sum of scores, scored attempts] of one skill for the given sentences. */
    @Query(
            "select a.sentenceId, sum(a.score), count(a) from SkillAttempt a where a.userId ="
                    + " :userId and a.skill = :skill and a.skipped = false and a.sentenceId in"
                    + " :sentenceIds group by a.sentenceId")
    List<Object[]> totalsBySentence(Long userId, Skill skill, Collection<Long> sentenceIds);

    /** [kana id, sum of scores, scored attempts] of one skill for the given kana (D56). */
    @Query(
            "select a.kanaId, sum(a.score), count(a) from SkillAttempt a where a.userId = :userId"
                    + " and a.skill = :skill and a.skipped = false and a.kanaId in :kanaIds"
                    + " group by a.kanaId")
    List<Object[]> totalsByKana(Long userId, Skill skill, Collection<Long> kanaIds);

    /**
     * [skill, sentence id, kana id] of every sentence or kana whose latest scored attempt in that
     * skill is below {@code below} and was made since {@code from} (D55 "mistakes").
     */
    @Query(
            "select a.skill, a.sentenceId, a.kanaId from SkillAttempt a where a.userId = :userId"
                    + " and a.skipped = false and a.localDate >= :from and a.score < :below"
                    + " and (a.sentenceId is not null or a.kanaId is not null)"
                    + " and a.id = (select max(b.id) from SkillAttempt b where b.userId = a.userId"
                    + " and b.skill = a.skill and b.skipped = false"
                    + " and (b.sentenceId = a.sentenceId or b.kanaId = a.kanaId))")
    List<Object[]> latestBelow(Long userId, LocalDate from, int below);

    /** [sentence id, best score] of one skill for the given sentences (D57). */
    @Query(
            "select a.sentenceId, max(a.score) from SkillAttempt a where a.userId = :userId"
                    + " and a.skill = :skill and a.skipped = false and a.sentenceId in"
                    + " :sentenceIds group by a.sentenceId")
    List<Object[]> bestBySentence(Long userId, Skill skill, Collection<Long> sentenceIds);

    /** The latest practice-session attempt (no lesson) of one local day. */
    Optional<SkillAttempt> findFirstByUserIdAndLocalDateAndLessonIdIsNullOrderByIdDesc(
            Long userId, LocalDate localDate);
}
