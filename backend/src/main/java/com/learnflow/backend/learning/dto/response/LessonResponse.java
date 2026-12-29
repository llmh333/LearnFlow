package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.learning.domain.LessonState;
import com.learnflow.backend.srs.dto.response.GrammarQuestionResponse;
import java.util.List;

/** An open lesson ready to play, its items grouped by type in lesson order. */
public record LessonResponse(
        String key,
        String title,
        String unitKey,
        String courseKey,
        LessonState state,
        List<KanaResponse> kana,
        List<WordItemResponse> words,
        List<HanCharacterItemResponse> characters,
        List<GrammarItemResponse> grammar,
        List<SentenceItemResponse> sentences,
        PassageResponse passage,
        List<GrammarQuestionResponse> grammarQuestions) {}
