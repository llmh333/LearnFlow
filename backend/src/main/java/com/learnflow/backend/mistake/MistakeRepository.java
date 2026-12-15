package com.learnflow.backend.mistake;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.mistake.domain.Mistake;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MistakeRepository extends JpaRepository<Mistake, Long> {

    /** Open exercise mistakes about any of these sentences or kana. */
    @Query(
            "select m from Mistake m where m.userId = :userId and m.resolvedAt is null"
                    + " and (m.sentenceId in :sentenceIds or m.kanaId in :kanaIds)")
    List<Mistake> findOpenAbout(
            Long userId, Collection<Long> sentenceIds, Collection<Long> kanaIds);

    /** Exercise mistakes due by {@code day}, oldest due first. */
    List<Mistake> findByUserIdAndResolvedAtIsNullAndDueOnLessThanEqualOrderByDueOnAscIdAsc(
            Long userId, LocalDate day, Pageable page);

    long countByUserIdAndResolvedAtIsNullAndDueOnLessThanEqual(Long userId, LocalDate day);

    /** Open exercise mistakes of one skill. */
    List<Mistake> findByUserIdAndSkillAndResolvedAtIsNullAndDueOnIsNotNull(
            Long userId, Skill skill);

    /** Open exercise mistakes per skill: {@code [skill, count]}. */
    @Query(
            "select m.skill, count(m) from Mistake m where m.userId = :userId"
                    + " and m.resolvedAt is null and m.dueOn is not null group by m.skill")
    List<Object[]> countOpenBySkill(Long userId);

    /** Open mistakes (any source), most recently wrong first. */
    Page<Mistake> findByUserIdAndResolvedAtIsNullOrderByLastWrongAtDescIdDesc(
            Long userId, Pageable page);

    /** Fixed mistakes, most recently fixed first. */
    Page<Mistake> findByUserIdAndResolvedAtIsNotNullOrderByResolvedAtDescIdDesc(
            Long userId, Pageable page);

    Optional<Mistake> findByIdAndUserId(Long id, Long userId);

    /** Open mistakes per grammar point: {@code [grammar point id, count]}. */
    @Query(
            "select m.grammarPointId, count(m) from Mistake m where m.userId = :userId"
                    + " and m.resolvedAt is null and m.grammarPointId is not null"
                    + " group by m.grammarPointId")
    List<Object[]> countOpenByGrammarPoint(Long userId);
}
