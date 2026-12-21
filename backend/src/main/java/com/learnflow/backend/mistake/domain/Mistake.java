package com.learnflow.backend.mistake.domain;

import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.mistake.engine.MistakeSchedule.Next;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * One entry of a learner's mistake book (D60). Targets are plain ids into {@code curriculum}; the
 * DB checks that an exercise mistake has a skill and exactly one sentence or kana, and that only
 * exercise mistakes are ever due.
 */
@Entity
@Table(name = "mistake")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Mistake {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MistakeSource source;

    @Enumerated(EnumType.STRING)
    private Skill skill;

    @Column(name = "sentence_id")
    private Long sentenceId;

    @Column(name = "kana_id")
    private Long kanaId;

    @Column(name = "grammar_point_id")
    private Long grammarPointId;

    private String original;

    private String corrected;

    private String explanation;

    @Column(name = "times_wrong", nullable = false)
    private int timesWrong;

    @Column(nullable = false)
    private int fixes;

    @Column(name = "first_wrong_at", nullable = false)
    private Instant firstWrongAt;

    @Column(name = "last_wrong_at", nullable = false)
    private Instant lastWrongAt;

    @Column(name = "due_on")
    private LocalDate dueOn;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    /**
     * Language of what the mistake is about, so the book is scoped to the language studied (D70).
     */
    @Column(name = "language_code", nullable = false)
    private String languageCode;

    /** A sentence or kana scored below 50 (exactly one of the two ids is set). */
    public static Mistake exercise(
            Long userId,
            String languageCode,
            Skill skill,
            Long sentenceId,
            Long kanaId,
            Instant now,
            LocalDate dueOn) {
        Mistake m = new Mistake();
        m.userId = userId;
        m.languageCode = languageCode;
        m.source = MistakeSource.EXERCISE;
        m.skill = skill;
        m.sentenceId = sentenceId;
        m.kanaId = kanaId;
        m.timesWrong = 1;
        m.fixes = 0;
        m.firstWrongAt = now;
        m.lastWrongAt = now;
        m.dueOn = dueOn;
        return m;
    }

    /** A mistake the AI found in a conversation: never due (D67). */
    public static Mistake fromAi(
            Long userId,
            String languageCode,
            Long grammarPointId,
            String original,
            String corrected,
            String explanation,
            Instant now) {
        Mistake m = new Mistake();
        m.userId = userId;
        m.languageCode = languageCode;
        m.source = MistakeSource.AI_CONVERSATION;
        m.grammarPointId = grammarPointId;
        m.original = original;
        m.corrected = corrected;
        m.explanation = explanation;
        m.timesWrong = 1;
        m.fixes = 0;
        m.firstWrongAt = now;
        m.lastWrongAt = now;
        return m;
    }

    /** Applies one attempt's outcome (D61). */
    public void apply(Next next, Instant now) {
        if (next.wrong()) {
            timesWrong++;
            lastWrongAt = now;
        }
        fixes = next.fixes();
        dueOn = next.dueOn();
        if (next.resolved()) {
            resolvedAt = now;
        }
    }
}
