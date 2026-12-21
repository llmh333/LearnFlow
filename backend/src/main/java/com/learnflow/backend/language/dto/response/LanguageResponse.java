package com.learnflow.backend.language.dto.response;

import com.learnflow.backend.language.domain.Language;

/** A language the app teaches; {@code speechLocale} is the BCP 47 tag for voice (D74). */
public record LanguageResponse(Short id, String code, String name, String speechLocale) {

    public static LanguageResponse from(Language language) {
        return new LanguageResponse(
                language.getId(),
                language.getCode(),
                language.getName(),
                language.getSpeechLocale());
    }
}
