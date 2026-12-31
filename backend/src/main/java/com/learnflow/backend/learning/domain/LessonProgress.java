package com.learnflow.backend.learning.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * A user's progress on one lesson (D19). The lesson is referenced by id: it lives in curriculum.
 */
@Entity
@Table(name = "lesson_progress")
@IdClass(LessonProgressId.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LessonProgress {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Id
    @Column(name = "lesson_id")
    private Long lessonId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LessonStatus status;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    private Short score;

    public LessonProgress(Long userId, Long lessonId, Instant now) {
        this.userId = userId;
        this.lessonId = lessonId;
        this.status = LessonStatus.STARTED;
        this.startedAt = now;
    }

    /** Completing again keeps the best score and the first date, which can keep a course free. */
    public void complete(int score, Instant now) {
        this.status = LessonStatus.COMPLETED;
        if (completedAt == null) {
            this.completedAt = now;
        }
        this.score = (short) Math.max(score, this.score == null ? 0 : this.score);
    }

    /** Skipped by passing the unit's placement test; never overrides a real completion. */
    public void testOut(int score, Instant now) {
        if (status.isDone()) {
            return;
        }
        this.status = LessonStatus.TESTED_OUT;
        this.completedAt = now;
        this.score = (short) score;
    }
}
