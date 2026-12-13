package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.ExampleSentence;

/**
 * An example sentence. {@code furigana} is the bracket form 先生[せんせい]は… (D45), null when the
 * sentence has none.
 */
public record SentenceItemResponse(
        Long id, String key, String text, String reading, String furigana, String translationVi) {

    public static SentenceItemResponse from(ExampleSentence s) {
        return new SentenceItemResponse(
                s.getId(),
                s.getContentKey(),
                s.getText(),
                s.getReading(),
                s.getFurigana(),
                s.getTranslationVi());
    }
}
