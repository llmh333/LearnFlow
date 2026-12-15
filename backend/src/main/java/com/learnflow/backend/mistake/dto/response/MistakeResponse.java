package com.learnflow.backend.mistake.dto.response;

import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.mistake.domain.MistakeSource;
import java.time.Instant;
import java.time.LocalDate;

/**
 * One mistake of the book (D60). An exercise mistake has a {@code skill} and a {@code sentence} or
 * {@code kana}; an AI one has {@code original}, {@code corrected} and maybe {@code explanation} and
 * {@code grammar}. {@code fixes} counts toward the two that resolve it; {@code dueOn} is null when
 * it is never reviewed (AI) or already fixed.
 */
public record MistakeResponse(
        Long id,
        MistakeSource source,
        Skill skill,
        SentenceItemResponse sentence,
        KanaResponse kana,
        MistakeGrammarResponse grammar,
        String original,
        String corrected,
        String explanation,
        int timesWrong,
        int fixes,
        Instant lastWrongAt,
        LocalDate dueOn,
        Instant resolvedAt) {}
