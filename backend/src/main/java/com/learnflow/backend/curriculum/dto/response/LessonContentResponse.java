package com.learnflow.backend.curriculum.dto.response;

import com.learnflow.backend.curriculum.domain.Lesson;
import com.learnflow.backend.curriculum.domain.LessonItem;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;

/**
 * What a lesson teaches, grouped by item type; each list keeps the lesson's item order. {@code
 * passage} is the lesson's dialogue or reading text (D44), null when it has none.
 */
public record LessonContentResponse(
        Long id,
        String key,
        String title,
        String unitKey,
        String courseKey,
        List<KanaResponse> kana,
        List<WordItemResponse> words,
        List<HanCharacterItemResponse> characters,
        List<GrammarItemResponse> grammar,
        List<SentenceItemResponse> sentences,
        PassageResponse passage) {

    public static LessonContentResponse from(Lesson l, PassageResponse passage) {
        return new LessonContentResponse(
                l.getId(),
                l.getContentKey(),
                l.getTitle(),
                l.getUnit().getContentKey(),
                l.getUnit().getCourse().getContentKey(),
                items(l, i -> i.getKana() == null ? null : KanaResponse.from(i.getKana())),
                items(l, i -> i.getWord() == null ? null : WordItemResponse.from(i.getWord())),
                items(
                        l,
                        i ->
                                i.getHanCharacter() == null
                                        ? null
                                        : HanCharacterItemResponse.from(i.getHanCharacter())),
                items(
                        l,
                        i ->
                                i.getGrammarPoint() == null
                                        ? null
                                        : GrammarItemResponse.from(i.getGrammarPoint())),
                items(
                        l,
                        i ->
                                i.getSentence() == null
                                        ? null
                                        : SentenceItemResponse.from(i.getSentence())),
                passage);
    }

    private static <T> List<T> items(Lesson l, Function<LessonItem, T> map) {
        return l.getItems().stream().map(map).filter(Objects::nonNull).toList();
    }
}
