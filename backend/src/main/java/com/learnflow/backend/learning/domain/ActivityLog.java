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

/** One finished lesson, test-out (D29) or practice session (D58). Append-only. */
@Entity
@Table(name = "activity_log")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ActivityLog {

    /** Longest duration one activity may report; a forgotten open tab must not add hours. */
    public static final int MAX_DURATION_SECONDS = 3600;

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
    @Column(name = "activity_type", nullable = false)
    private ActivityType activityType;

    @Column(name = "lesson_id")
    private Long lessonId;

    @Column(name = "course_id")
    private Long courseId;

    @Column(name = "duration_seconds", nullable = false)
    private Integer durationSeconds;

    public ActivityLog(
            Long userId,
            Instant occurredAt,
            LocalDate localDate,
            ActivityType activityType,
            Long lessonId,
            Long courseId,
            Integer durationSeconds) {
        this.userId = userId;
        this.occurredAt = occurredAt;
        this.localDate = localDate;
        this.activityType = activityType;
        this.lessonId = lessonId;
        this.courseId = courseId;
        this.durationSeconds =
                durationSeconds == null ? 0 : Math.clamp(durationSeconds, 0, MAX_DURATION_SECONDS);
    }
}
