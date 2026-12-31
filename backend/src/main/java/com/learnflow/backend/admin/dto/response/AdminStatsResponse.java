package com.learnflow.backend.admin.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * The owner's numbers.
 *
 * @param days the last 30 days, oldest first
 * @param learners who studied in those days, the latest first
 * @param months the last 12 months, oldest first
 * @param payments the newest ones
 */
public record AdminStatsResponse(
        Totals totals,
        List<Day> days,
        List<Learner> learners,
        List<Month> months,
        List<Language> languages,
        List<Retention> retention,
        List<Payment> payments) {

    /** "Active" is having finished a lesson, a practice or a review that day. */
    public record Totals(
            int users,
            int newLast7Days,
            int newLast30Days,
            int verified,
            int locked,
            int pro,
            int activeToday,
            int activeLast7Days,
            int activeLast30Days,
            long revenueVnd) {}

    public record Day(LocalDate date, int signUps, int activeLearners, int aiCalls) {}

    /**
     * @param studiedOn the days they studied, oldest first
     */
    public record Learner(Long id, String displayName, String email, List<LocalDate> studiedOn) {}

    /**
     * @param month its first day
     */
    public record Month(LocalDate month, long revenueVnd, int payments) {}

    public record Language(String code, int learners) {}

    /**
     * How many came back exactly {@code day} days after signing up, out of those who signed up long
     * enough ago.
     */
    public record Retention(int day, int learners, int cameBack) {}

    /**
     * @param email null once the account is deleted
     */
    public record Payment(
            Long id,
            String email,
            int amountVnd,
            String reference,
            Instant paidAt,
            Instant endsAt) {}
}
