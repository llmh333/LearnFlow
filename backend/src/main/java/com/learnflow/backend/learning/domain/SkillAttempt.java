package com.learnflow.backend.learning.domain;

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
 * One skill exercise (D49); {@code score} is null when it was skipped. It is about a sentence, a
 * kana (D56) or neither, never both. Append-only.
 */
@Entity
@Table(name = "skill_attempt")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SkillAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(name = "local_date", nullable = false)
    private LocalDate localDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "skill", nullable = false)
    private Skill skill;

    @Column(name = "lesson_id")
    private Long lessonId;

    @Column(name = "sentence_id")
    private Long sentenceId;

    @Column(name = "kana_id")
    private Long kanaId;

    @Column(name = "score")
    private Short score;

    @Column(name = "skipped", nullable = false)
    private boolean skipped;

    public SkillAttempt(
            Long userId,
            Instant occurredAt,
            LocalDate localDate,
            Skill skill,
            Long lessonId,
            Long sentenceId,
            Long kanaId,
            Integer score) {
        this.userId = userId;
        this.occurredAt = occurredAt;
        this.localDate = localDate;
        this.skill = skill;
        this.lessonId = lessonId;
        this.sentenceId = sentenceId;
        this.kanaId = kanaId;
        this.score = score == null ? null : score.shortValue();
        this.skipped = score == null;
    }
}
