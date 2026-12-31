package com.learnflow.backend.billing;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds {@code app.billing.*}: what the free plan allows (D99, D109, D119, D125).
 *
 * @param startsAt when the plans begin to apply; null while the sale is not open
 * @param testUserIds accounts the plans apply to already
 * @param courses limits by course key; a course that is not listed is free
 */
@ConfigurationProperties(prefix = "app.billing")
public record BillingProperties(
        Instant startsAt,
        List<Long> testUserIds,
        int freeWeeklyAi,
        int proWeeklyAi,
        Map<String, CourseLimits> courses) {

    public BillingProperties {
        testUserIds = testUserIds == null ? List.of() : testUserIds;
    }

    /**
     * @param freeUnits how many units, from the first, are free
     * @param keepFreeLessons lessons done before the sale that keep the whole course free
     */
    public record CourseLimits(int freeUnits, int keepFreeLessons) {}
}
