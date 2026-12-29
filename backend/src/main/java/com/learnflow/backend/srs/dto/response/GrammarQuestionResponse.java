package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse.ClozeResponse;
import java.util.List;

/** "Pick the missing part" of one example of a grammar point, asked outside review (D113). */
public record GrammarQuestionResponse(
        String grammarKey,
        SentenceItemResponse sentence,
        ClozeResponse cloze,
        String answer,
        List<String> options) {}
