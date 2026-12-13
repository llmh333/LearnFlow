package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.ExampleSentence;

/** An example sentence. */
public record SentenceItemResponse(
        Long id, String key, String text, String reading, String translationVi) {

    public static SentenceItemResponse from(ExampleSentence s) {
        return new SentenceItemResponse(
                s.getId(), s.getContentKey(), s.getText(), s.getReading(), s.getTranslationVi());
    }
}
