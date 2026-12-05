package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import java.util.List;

/**
 * A due card, ready to ask. {@code options} are the multiple-choice answers (romaji for {@code
 * KANA_TO_ROMAJI}, characters for {@code AUDIO_TO_KANA}); empty for self-graded questions.
 */
public record ReviewCardResponse(
        Long cardId,
        CardState state,
        QuestionType questionType,
        KanaResponse kana,
        List<String> options) {}
