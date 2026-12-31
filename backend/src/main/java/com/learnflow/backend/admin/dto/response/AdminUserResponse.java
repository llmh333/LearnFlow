package com.learnflow.backend.admin.dto.response;

import java.time.Instant;
import java.time.LocalDate;

/**
 * One account in the admin list.
 *
 * @param languageCode the language they study now
 * @param lastStudiedOn null if they never studied
 * @param proUntil null without a running Pro period
 */
public record AdminUserResponse(
        Long id,
        String email,
        String displayName,
        boolean admin,
        boolean emailVerified,
        Instant createdAt,
        Instant lockedAt,
        String languageCode,
        LocalDate lastStudiedOn,
        int lessonsDone,
        Instant proUntil,
        long paidVnd) {}
