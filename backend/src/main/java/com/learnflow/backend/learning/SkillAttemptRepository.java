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

    /**
     * Attempts about content of one language (D70), told by the prefix of its key; an attempt about
     * nothing in particular counts in every language.
     */
    String OF_LANGUAGE =
            " left join ExampleSentence s on s.id = a.sentenceId left join Kana k on k.id ="
                + " a.kanaId left join Lesson l on l.id = a.lessonId where coalesce(s.contentKey,"
                + " k.contentKey, l.contentKey, concat(:language, '.')) like concat(:language,"
                + " '.%')";

    /** [skill, average score, attempts] of scored (not skipped) attempts since {@code from}. */
    @Query(
            "select a.skill, avg(a.score), count(a) from SkillAttempt a"
                    + OF_LANGUAGE
                    + " and a.userId = :userId and a.localDate >= :from and a.skipped = false"
                    + " group by a.skill")
    List<Object[]> averageBySkillSince(Long userId, String language, LocalDate from);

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

    /** [sentence id, best score] of one skill for the given sentences (D57). */
    @Query(
            "select a.sentenceId, max(a.score) from SkillAttempt a where a.userId = :userId"
                    + " and a.skill = :skill and a.skipped = false and a.sentenceId in"
                    + " :sentenceIds group by a.sentenceId")
    List<Object[]> bestBySentence(Long userId, Skill skill, Collection<Long> sentenceIds);

    /** The latest practice-session attempt (no lesson) of one local day. */
    @Query(
            "select a from SkillAttempt a"
                    + OF_LANGUAGE
                    + " and a.userId = :userId and a.localDate = :day and a.lessonId is null"
                    + " order by a.id desc limit 1")
    Optional<SkillAttempt> latestPractice(Long userId, String language, LocalDate day);
}
