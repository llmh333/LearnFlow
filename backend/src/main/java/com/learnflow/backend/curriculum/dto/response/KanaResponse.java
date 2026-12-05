package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.Kana;
import com.learnflow.backend.curriculum.domain.KanaGroup;
import com.learnflow.backend.curriculum.domain.KanaScript;

/** One kana character of the global content. */
public record KanaResponse(
        Long id,
        String key,
        String character,
        String romaji,
        KanaScript script,
        KanaGroup group,
        String row,
        int position) {

    public static KanaResponse from(Kana k) {
        return new KanaResponse(
                k.getId(),
                k.getContentKey(),
                k.getCharacter(),
                k.getRomaji(),
                k.getScript(),
                k.getKanaGroup(),
                k.getRowLabel(),
                k.getPosition());
    }
}
