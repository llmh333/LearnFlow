package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import java.util.List;

/**
 * A due card, ready to ask. Exactly one of {@code kana}, {@code word}, {@code character} is set.
 * {@code answer} is what counts as right (romaji, meaning, character or reading, per question
 * type); {@code options} are the multiple-choice answers and are empty for typed or self-graded
 * questions.
 */
public record ReviewCardResponse(
        Long cardId,
        CardState state,
        QuestionType questionType,
        KanaResponse kana,
        WordItemResponse word,
        HanCharacterItemResponse character,
        String answer,
        List<String> options) {}
