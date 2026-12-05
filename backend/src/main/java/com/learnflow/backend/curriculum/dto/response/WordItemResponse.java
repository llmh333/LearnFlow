package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.Word;
import java.util.List;

/**
 * A word as taught in a lesson or asked in a review. {@code written} is null for kana-only words.
 */
public record WordItemResponse(
        Long id,
        String key,
        String language,
        String written,
        String reading,
        List<String> meaningsVi,
        List<String> partOfSpeech,
        String level,
        String note) {

    public static WordItemResponse from(Word w) {
        return new WordItemResponse(
                w.getId(),
                w.getContentKey(),
                w.getLanguage().getCode(),
                w.getWritten(),
                w.getReading(),
                List.copyOf(w.getMeaningsVi()),
                List.copyOf(w.getPartOfSpeech()),
                w.getLevel() == null ? null : w.getLevel().getCode(),
                w.getNote());
    }
}
