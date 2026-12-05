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
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One answer to one card; append-only. */
@Entity
@Table(name = "review_log")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReviewLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "card_id", nullable = false)
    private Long cardId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "reviewed_at", nullable = false)
    private Instant reviewedAt;

    @Column(name = "local_date", nullable = false)
    private LocalDate localDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "question_type", nullable = false)
    private QuestionType questionType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Rating rating;

    @Column(name = "prev_interval_days", nullable = false)
    private Double prevIntervalDays;

    @Column(name = "new_interval_days", nullable = false)
    private Double newIntervalDays;

    @Column(name = "response_ms")
    private Integer responseMs;

    public ReviewLog(
            SrsCard card,
            Instant reviewedAt,
            LocalDate localDate,
            QuestionType questionType,
            Rating rating,
            double prevIntervalDays,
            Integer responseMs) {
        this.cardId = card.getId();
        this.userId = card.getUserId();
        this.reviewedAt = reviewedAt;
        this.localDate = localDate;
        this.questionType = questionType;
        this.rating = rating;
        this.prevIntervalDays = prevIntervalDays;
        this.newIntervalDays = card.getIntervalDays();
        this.responseMs = responseMs;
    }
}
