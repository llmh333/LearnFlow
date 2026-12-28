package com.learnflow.backend.feedback.domain;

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

@Entity
@Table(name = "feedback")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Feedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FeedbackCategory category;

    @Column(nullable = false)
    private String message;

    private String page;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Feedback(
            Long userId,
            FeedbackCategory category,
            String message,
            String page,
            Instant createdAt) {
        this.userId = userId;
        this.category = category;
        this.message = message;
        this.page = page;
        this.createdAt = createdAt;
    }
}
