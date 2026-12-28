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

    List<SrsCard> findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
            Long userId, String languageCode, Instant now, Pageable page);

    long countByUserIdAndLanguageCodeAndDueAtLessThanEqual(
            Long userId, String languageCode, Instant now);

    List<SrsCard> findByUserIdAndLanguageCode(Long userId, String languageCode);

    List<SrsCard> findByUserIdAndKanaIdIn(Long userId, Collection<Long> kanaIds);

    List<SrsCard> findByUserIdAndWordIdIn(Long userId, Collection<Long> wordIds);

    List<SrsCard> findByUserIdAndHanCharacterIdIn(Long userId, Collection<Long> hanCharacterIds);

    List<SrsCard> findByUserIdAndGrammarPointIdIn(Long userId, Collection<Long> grammarPointIds);

    List<SrsCard> findByUserIdAndLanguageCodeAndWordIdIsNotNullOrderByCreatedAtDescIdDesc(
            Long userId, String languageCode, Pageable page);

    List<SrsCard> findByUserIdAndLanguageCodeAndGrammarPointIdIsNotNullOrderByCreatedAtDescIdDesc(
            Long userId, String languageCode, Pageable page);

    /** New items since the start of the user's local day, without tested-out or added cards. */
    long countByUserIdAndLanguageCodeAndCountsAsNewTrueAndCreatedAtGreaterThanEqual(
            Long userId, String languageCode, Instant since);
}
