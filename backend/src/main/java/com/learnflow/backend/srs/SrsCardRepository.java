package com.learnflow.backend.srs;

import com.learnflow.backend.srs.domain.SrsCard;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SrsCardRepository extends JpaRepository<SrsCard, Long> {

    Optional<SrsCard> findByIdAndUserId(Long id, Long userId);

    List<SrsCard> findByUserIdAndDueAtLessThanEqualOrderByDueAtAsc(
            Long userId, Instant now, Pageable page);

    long countByUserIdAndDueAtLessThanEqual(Long userId, Instant now);

    List<SrsCard> findByUserId(Long userId);

    List<SrsCard> findByUserIdAndKanaIdIn(Long userId, Collection<Long> kanaIds);

    List<SrsCard> findByUserIdAndWordIdIn(Long userId, Collection<Long> wordIds);

    List<SrsCard> findByUserIdAndHanCharacterIdIn(Long userId, Collection<Long> hanCharacterIds);

    List<SrsCard> findByUserIdAndGrammarPointIdIn(Long userId, Collection<Long> grammarPointIds);

    List<SrsCard> findByUserIdAndWordIdIsNotNullOrderByCreatedAtDescIdDesc(
            Long userId, Pageable page);

    List<SrsCard> findByUserIdAndGrammarPointIdIsNotNullOrderByCreatedAtDescIdDesc(
            Long userId, Pageable page);

    /** Cards created since the start of the user's local day: the "new items today" count. */
    long countByUserIdAndCreatedAtGreaterThanEqual(Long userId, Instant since);
}
