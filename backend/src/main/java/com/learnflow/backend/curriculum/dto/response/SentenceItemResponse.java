package com.learnflow.backend.curriculum.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.learnflow.backend.curriculum.domain.ExampleSentence;
import java.util.regex.Pattern;

/**
 * An example sentence. {@code furigana} is the bracket form 先生[せんせい]は… (D45), null when the
 * sentence has none.
 */
public record SentenceItemResponse(
        Long id, String key, String text, String reading, String furigana, String translationVi) {

    private static final Pattern SENTENCE_END = Pattern.compile("[。.!?！？][”」\"]?$");

    /** A single word to read or hear in a pronunciation lesson (D114): it has no end mark. */
    @JsonIgnore
    public boolean isWord() {
        return !SENTENCE_END.matcher(text).find();
    }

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
