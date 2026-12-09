package com.learnflow.backend.srs.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * A user's review card for one content item (D14, D20). Targets are plain ids: the content lives in
 * {@code curriculum}, which this module reads through {@code CurriculumService} only. Exactly one
 * target is set; the DB enforces it with a CHECK.
 */
@Entity
@Table(name = "srs_card")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SrsCard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "kana_id")
    private Long kanaId;

    @Column(name = "word_id")
    private Long wordId;

    @Column(name = "han_character_id")
    private Long hanCharacterId;

    @Column(name = "grammar_point_id")
    private Long grammarPointId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CardState state;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Column(name = "interval_days", nullable = false)
    private Double intervalDays;

    @Column(name = "ease_factor", nullable = false)
    private Double easeFactor;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static SrsCard create(
            Long userId,
            CardTarget target,
            Long targetId,
            CardState state,
            double intervalDays,
            double easeFactor,
            Instant dueAt,
            Instant now) {
        SrsCard card = new SrsCard();
        card.userId = userId;
        switch (target) {
            case KANA -> card.kanaId = targetId;
            case WORD -> card.wordId = targetId;
            case HAN_CHARACTER -> card.hanCharacterId = targetId;
        }
        card.state = state;
        card.intervalDays = intervalDays;
        card.easeFactor = easeFactor;
        card.dueAt = dueAt;
        card.createdAt = now;
        return card;
    }

    /** The content kind this card asks about; null for kinds R3 cannot ask yet (grammar). */
    public CardTarget target() {
        if (kanaId != null) {
            return CardTarget.KANA;
        }
        if (wordId != null) {
            return CardTarget.WORD;
        }
        return hanCharacterId != null ? CardTarget.HAN_CHARACTER : null;
    }

    public Long targetId() {
        CardTarget target = target();
        if (target == null) {
            return null;
        }
        return switch (target) {
            case KANA -> kanaId;
            case WORD -> wordId;
            case HAN_CHARACTER -> hanCharacterId;
        };
    }

    public void reschedule(CardState state, double intervalDays, double easeFactor, Instant dueAt) {
        this.state = state;
        this.intervalDays = intervalDays;
        this.easeFactor = easeFactor;
        this.dueAt = dueAt;
    }
}
