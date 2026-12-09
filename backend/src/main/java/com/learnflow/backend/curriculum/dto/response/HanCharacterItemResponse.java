package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.HanCharacter;
import com.learnflow.backend.curriculum.domain.HanCharacterReading;
import com.learnflow.backend.curriculum.domain.ReadingKind;
import java.util.List;
import java.util.stream.Stream;

/** A kanji/hanzi as taught in a lesson or asked in a review; readings split by kind, in order. */
public record HanCharacterItemResponse(
        Long id,
        String key,
        String language,
        String character,
        List<String> meaningsVi,
        List<String> hanViet,
        List<String> onReadings,
        List<String> kunReadings,
        Short strokeCount,
        String level) {

    public static HanCharacterItemResponse from(HanCharacter h) {
        return new HanCharacterItemResponse(
                h.getId(),
                h.getContentKey(),
                h.getLanguage().getCode(),
                h.getCharacter(),
                List.copyOf(h.getMeaningsVi()),
                List.copyOf(h.getHanViet()),
                readings(h, ReadingKind.ON),
                readings(h, ReadingKind.KUN),
                h.getStrokeCount(),
                h.getLevel() == null ? null : h.getLevel().getCode());
    }

    private static List<String> readings(HanCharacter h, ReadingKind kind) {
        return h.getReadings().stream()
                .filter(r -> r.getKind() == kind)
                .map(HanCharacterReading::getValue)
                .toList();
    }

    /**
     * Every reading, on first: what a reading question may accept or must avoid as a distractor.
     */
    public List<String> allReadings() {
        return Stream.concat(onReadings.stream(), kunReadings.stream()).toList();
    }
}
