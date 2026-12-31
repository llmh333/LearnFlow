package com.learnflow.backend.ai.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** The learner's 7-day AI window (D99); writes go through the upsert in AiUsageWeekRepository. */
@Entity
@Table(name = "ai_usage_week")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AiUsageWeek {

    public static final Duration LENGTH = Duration.ofDays(7);

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "call_count", nullable = false)
    private Integer callCount;

    public Instant endsAt() {
        return startedAt.plus(LENGTH);
    }
}
