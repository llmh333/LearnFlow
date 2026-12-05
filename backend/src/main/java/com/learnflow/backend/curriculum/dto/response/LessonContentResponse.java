package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.Lesson;
import com.learnflow.backend.curriculum.domain.LessonItem;
import java.util.List;
import java.util.Objects;

/**
 * What a lesson teaches. R2 only plays kana lessons, so only kana items are listed; words, kanji,
 * grammar and sentences join in R3.
 */
public record LessonContentResponse(
        Long id,
        String key,
        String title,
        String unitKey,
        String courseKey,
        List<KanaResponse> kana) {

    public static LessonContentResponse from(Lesson l) {
        return new LessonContentResponse(
                l.getId(),
                l.getContentKey(),
                l.getTitle(),
                l.getUnit().getContentKey(),
                l.getUnit().getCourse().getContentKey(),
                l.getItems().stream()
                        .map(LessonItem::getKana)
                        .filter(Objects::nonNull)
                        .map(KanaResponse::from)
                        .toList());
    }
}
