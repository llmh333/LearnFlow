package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.Word;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WordRepository extends JpaRepository<Word, Long> {

    /**
     * Dictionary search within one language. {@code query} null = no text filter; it matches a
     * reading prefix, or a substring of the written form or of any Vietnamese/English meaning.
     * Exact reading/written matches come first, then easiest level first (unleveled last), then
     * reading. LIKE wildcards in the user input must already be escaped with a backslash. Drafts
     * are hidden unless {@code includeDrafts}.
     */
    @Query(
            value =
                    """
                    SELECT w.* FROM word w
                    JOIN language l ON l.id = w.language_id
                    LEFT JOIN proficiency_level p ON p.id = w.level_id
                    WHERE l.code = :language
                      AND (:includeDrafts OR w.status = 'REVIEWED')
                      AND (CAST(:level AS varchar) IS NULL OR p.code = :level)
                      AND (CAST(:query AS varchar) IS NULL
                           OR w.reading LIKE :query || '%' ESCAPE '\\'
                           OR w.written LIKE '%' || :query || '%' ESCAPE '\\'
                           OR array_to_string(w.meanings_vi, '|') ILIKE '%' || :query || '%' ESCAPE '\\'
                           OR array_to_string(w.meanings_en, '|') ILIKE '%' || :query || '%' ESCAPE '\\')
                    ORDER BY (w.reading = :exact OR w.written = :exact) DESC,
                             p.rank NULLS LAST, w.reading, w.id
                    """,
            countQuery =
                    """
                    SELECT count(*) FROM word w
                    JOIN language l ON l.id = w.language_id
                    LEFT JOIN proficiency_level p ON p.id = w.level_id
                    WHERE l.code = :language
                      AND (:includeDrafts OR w.status = 'REVIEWED')
                      AND (CAST(:level AS varchar) IS NULL OR p.code = :level)
                      AND (CAST(:query AS varchar) IS NULL
                           OR w.reading LIKE :query || '%' ESCAPE '\\'
                           OR w.written LIKE '%' || :query || '%' ESCAPE '\\'
                           OR array_to_string(w.meanings_vi, '|') ILIKE '%' || :query || '%' ESCAPE '\\'
                           OR array_to_string(w.meanings_en, '|') ILIKE '%' || :query || '%' ESCAPE '\\')
                    """,
            nativeQuery = true)
    Page<Word> search(
            String language,
            boolean includeDrafts,
            String level,
            String query,
            String exact,
            Pageable pageable);

    /** [level code (null = unleveled), word count] for one language. */
    @Query(
            "select p.code, count(w) from Word w left join w.level p"
                    + " where w.language.code = :language and (:includeDrafts = true or w.status ="
                    + " com.learnflow.backend.curriculum.domain.ContentStatus.REVIEWED)"
                    + " group by p.code")
    List<Object[]> countByLevel(String language, boolean includeDrafts);

    /**
     * Words of one language whose written form or reading starts with one of {@code starts}:
     * candidates for {@link com.learnflow.backend.curriculum.engine.WordMatcher}.
     */
    @Query(
            value =
                    """
                    SELECT w.* FROM word w
                    JOIN language l ON l.id = w.language_id
                    WHERE l.code = :language
                      AND (:includeDrafts OR w.status = 'REVIEWED')
                      AND (left(w.written, 1) IN (:starts) OR left(w.reading, 1) IN (:starts))
                    """,
            nativeQuery = true)
    List<Word> findStartingWithAny(
            String language, boolean includeDrafts, Collection<String> starts);

    /**
     * Words of one language whose headword or one of whose forms is {@code word} (lower case):
     * candidates for tap-to-look-up in languages with spaces (D74).
     */
    @Query(
            value =
                    """
                    SELECT w.* FROM word w
                    JOIN language l ON l.id = w.language_id
                    WHERE l.code = :language
                      AND (:includeDrafts OR w.status = 'REVIEWED')
                      AND (lower(w.written) = :word OR :word = ANY (w.forms))
                    """,
            nativeQuery = true)
    List<Word> findByHeadwordOrForm(String language, boolean includeDrafts, String word);

    /** {@code limit} items of one language and level: multiple-choice distractors. */
    @Query(
            "select w from Word w join w.level p where w.language.code = :language and p.code ="
                + " :level and (:includeDrafts = true or w.status ="
                + " com.learnflow.backend.curriculum.domain.ContentStatus.REVIEWED) order by w.id")
    List<Word> findPool(String language, String level, boolean includeDrafts, Pageable page);

    /** Like {@link #findPool} without a level filter, for unleveled items. */
    @Query(
            "select w from Word w where w.language.code = :language and (:includeDrafts = true or"
                    + " w.status = com.learnflow.backend.curriculum.domain.ContentStatus.REVIEWED)"
                    + " order by w.id")
    List<Word> findPoolAnyLevel(String language, boolean includeDrafts, Pageable page);
}
