package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import java.util.List;

/**
 * A due card, ready to ask. Exactly one of {@code kana}, {@code word}, {@code character}, {@code
 * grammar} is set. {@code answer} is what counts as right (romaji, meaning, character, reading,
 * hidden grammar part or whole sentence, per question type); {@code options} are the
 * multiple-choice answers and are empty for typed, rebuilt or self-graded questions. A grammar card
 * (D63) also has the example {@code sentence} it asks about, and for a cloze the {@code cloze}
 * around the hidden part.
 */
public record ReviewCardResponse(
        Long cardId,
        CardState state,
        QuestionType questionType,
        KanaResponse kana,
        WordItemResponse word,
        HanCharacterItemResponse character,
        GrammarItemResponse grammar,
        SentenceItemResponse sentence,
        ClozeResponse cloze,
        String answer,
        List<String> options) {

    /** The example sentence around its hidden grammar part. */
    public record ClozeResponse(String before, String after) {}
}
