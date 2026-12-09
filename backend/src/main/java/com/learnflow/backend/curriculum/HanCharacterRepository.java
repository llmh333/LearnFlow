package com.learnflow.backend.curriculum;

import com.learnflow.backend.curriculum.domain.HanCharacter;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface HanCharacterRepository extends JpaRepository<HanCharacter, Long> {

    /** {@code limit} items of one language and level: multiple-choice distractors. */
    @Query(
            "select h from HanCharacter h join h.level p where h.language.code = :language and"
                + " p.code = :level and (:includeDrafts = true or h.status ="
                + " com.learnflow.backend.curriculum.domain.ContentStatus.REVIEWED) order by h.id")
    List<HanCharacter> findPool(
            String language, String level, boolean includeDrafts, Pageable page);

    /** Like {@link #findPool} without a level filter, for unleveled items. */
    @Query(
            "select h from HanCharacter h where h.language.code = :language and (:includeDrafts ="
                + " true or h.status ="
                + " com.learnflow.backend.curriculum.domain.ContentStatus.REVIEWED) order by h.id")
    List<HanCharacter> findPoolAnyLevel(String language, boolean includeDrafts, Pageable page);
}
