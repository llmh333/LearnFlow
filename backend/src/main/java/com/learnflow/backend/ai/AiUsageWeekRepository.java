package com.learnflow.backend.ai;

import com.learnflow.backend.ai.domain.AiUsageWeek;
import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AiUsageWeekRepository extends JpaRepository<AiUsageWeek, Long> {

    /**
     * Counts one call; a window started at or before {@code expired} is over, so a new one opens.
     */
    @Modifying
    @Query(
            value =
                    "INSERT INTO ai_usage_week AS w (user_id, started_at, call_count)"
                            + " VALUES (:userId, :now, 1)"
                            + " ON CONFLICT (user_id) DO UPDATE SET"
                            + " call_count = CASE WHEN w.started_at <= :expired THEN 1"
                            + " ELSE w.call_count + 1 END,"
                            + " started_at = CASE WHEN w.started_at <= :expired"
                            + " THEN EXCLUDED.started_at ELSE w.started_at END",
            nativeQuery = true)
    void increment(
            @Param("userId") long userId,
            @Param("now") Instant now,
            @Param("expired") Instant expired);
}
