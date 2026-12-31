package com.learnflow.backend.admin;

import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Day;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Language;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Learner;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Month;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Payment;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Retention;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse.Totals;
import com.learnflow.backend.admin.dto.response.AdminUserResponse;
import com.learnflow.backend.billing.BillingService;
import java.sql.Date;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Read-only reports over every module's tables (D126): a count per learner through each module's
 * Service would be a query per row. Anything that writes goes through those Services.
 */
@Repository
public class AdminReportRepository {

    /** Who studied on which day; review_log is where a review counts as studying. */
    private static final String STUDIED =
            """
            WITH studied AS (
                SELECT user_id, local_date FROM activity_log WHERE local_date > :today - 30
                UNION
                SELECT user_id, local_date FROM review_log WHERE local_date > :today - 30
            )
            """;

    private static final String USERS =
            """
            FROM app_user u
                     LEFT JOIN user_profile p ON p.user_id = u.id
                     LEFT JOIN language l ON l.id = p.study_language_id
                     LEFT JOIN LATERAL (SELECT max(ends_at) FILTER (WHERE ends_at > :now) AS pro_until,
                                               coalesce(sum(amount_vnd), 0)               AS paid_vnd
                                        FROM subscription
                                        WHERE user_id = u.id) s ON TRUE
            WHERE (position(lower(:query) IN u.email) > 0
                OR position(lower(:query) IN lower(u.display_name)) > 0)
              AND (:filter = 'ALL'
                OR (:filter = 'PRO' AND s.pro_until IS NOT NULL)
                OR (:filter = 'LOCKED' AND u.locked_at IS NOT NULL))
            """;

    private final JdbcClient jdbc;

    public AdminReportRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Totals totals(Instant now) {
        return jdbc.sql(
                        STUDIED
                                + """
                                SELECT count(*)                                                         AS users,
                                       count(*) FILTER (WHERE created_at > :now - INTERVAL '7 days')    AS new_last7_days,
                                       count(*) FILTER (WHERE created_at > :now - INTERVAL '30 days')   AS new_last30_days,
                                       count(email_verified_at)                                         AS verified,
                                       count(locked_at)                                                 AS locked,
                                       (SELECT count(DISTINCT user_id) FROM subscription
                                        WHERE ends_at > :now)                                           AS pro,
                                       (SELECT count(DISTINCT user_id) FROM studied
                                        WHERE local_date = :today)                                      AS active_today,
                                       (SELECT count(DISTINCT user_id) FROM studied
                                        WHERE local_date > :today - 7)                                  AS active_last7_days,
                                       (SELECT count(DISTINCT user_id) FROM studied)                    AS active_last30_days,
                                       (SELECT coalesce(sum(amount_vnd), 0) FROM subscription)          AS revenue_vnd
                                FROM app_user
                                """)
                .param("now", now.atOffset(ZoneOffset.UTC))
                .param("today", today(now))
                .query(Totals.class)
                .single();
    }

    public List<Day> days(Instant now) {
        return jdbc.sql(
                        STUDIED
                                + """
                                SELECT d.date,
                                       (SELECT count(*) FROM app_user
                                        WHERE (created_at AT TIME ZONE :zone)::date = d.date)          AS sign_ups,
                                       (SELECT count(*) FROM studied WHERE local_date = d.date)        AS active_learners,
                                       (SELECT coalesce(sum(call_count), 0) FROM ai_usage
                                        WHERE local_date = d.date)                                     AS ai_calls
                                FROM (SELECT :today - n AS date FROM generate_series(0, 29) n) d
                                ORDER BY d.date
                                """)
                .param("today", today(now))
                .param("zone", BillingService.ZONE.getId())
                .query(Day.class)
                .list();
    }

    /** The learners seen last, with the days they studied. */
    public List<Learner> learners(Instant now) {
        return jdbc.sql(
                        STUDIED
                                + """
                                SELECT u.id, u.display_name, u.email,
                                       array_agg(s.local_date ORDER BY s.local_date) AS studied_on
                                FROM studied s JOIN app_user u ON u.id = s.user_id
                                GROUP BY u.id
                                ORDER BY max(s.local_date) DESC, count(*) DESC, u.id
                                LIMIT 12
                                """)
                .param("today", today(now))
                .query((row, n) ->
                        new Learner(
                                row.getLong("id"),
                                row.getString("display_name"),
                                row.getString("email"),
                                Stream.of((Date[]) row.getArray("studied_on").getArray())
                                        .map(Date::toLocalDate)
                                        .toList()))
                .list();
    }

    public List<Month> months(Instant now) {
        return jdbc.sql(
                        """
                        SELECT m.month, coalesce(sum(s.amount_vnd), 0) AS revenue_vnd, count(s.id) AS payments
                        FROM (SELECT (:month - make_interval(months => n))::date AS month
                              FROM generate_series(0, 11) n) m
                                 LEFT JOIN subscription s
                                           ON date_trunc('month', s.created_at AT TIME ZONE :zone)::date = m.month
                        GROUP BY m.month
                        ORDER BY m.month
                        """)
                .param("month", today(now).withDayOfMonth(1))
                .param("zone", BillingService.ZONE.getId())
                .query(Month.class)
                .list();
    }

    public List<Language> languages() {
        return jdbc.sql(
                        """
                        SELECT l.code, count(*) AS learners
                        FROM user_profile p JOIN language l ON l.id = p.study_language_id
                        GROUP BY l.code
                        ORDER BY learners DESC, l.code
                        """)
                .query(Language.class)
                .list();
    }

    /** The same rule as scripts/metrics.sql: only days that are over count. */
    public List<Retention> retention(Instant now) {
        return jdbc.sql(
                        """
                        WITH learner AS (
                            SELECT u.id,
                                   (u.created_at AT TIME ZONE p.timezone)::date AS signup_day,
                                   (:now AT TIME ZONE p.timezone)::date         AS today
                            FROM app_user u JOIN user_profile p ON p.user_id = u.id
                        )
                        SELECT s.day, count(l.id) AS learners,
                               count(l.id) FILTER (WHERE EXISTS (SELECT 1 FROM activity_log a
                                                                 WHERE a.user_id = l.id
                                                                   AND a.local_date = l.signup_day + s.day)) AS came_back
                        FROM (VALUES (1), (7), (30)) AS s (day)
                                 LEFT JOIN learner l ON l.signup_day + s.day < l.today
                        GROUP BY s.day
                        ORDER BY s.day
                        """)
                .param("now", now.atOffset(ZoneOffset.UTC))
                .query(Retention.class)
                .list();
    }

    public List<Payment> payments() {
        return jdbc.sql(
                        """
                        SELECT s.id, u.email, s.amount_vnd, s.reference, s.created_at AS paid_at, s.ends_at
                        FROM subscription s LEFT JOIN app_user u ON u.id = s.user_id
                        ORDER BY s.created_at DESC, s.id DESC
                        LIMIT 20
                        """)
                .query(Payment.class)
                .list();
    }

    /** Newest accounts first. */
    public List<AdminUserResponse> users(
            Instant now, String query, AdminUserFilter filter, int limit, long offset) {
        return jdbc.sql(
                        """
                        SELECT u.id, u.email, u.display_name, u.admin, u.created_at, u.locked_at,
                               u.email_verified_at IS NOT NULL AS email_verified,
                               l.code                          AS language_code,
                               greatest((SELECT max(local_date) FROM activity_log WHERE user_id = u.id),
                                        (SELECT max(local_date) FROM review_log WHERE user_id = u.id))
                                                               AS last_studied_on,
                               (SELECT count(*) FROM lesson_progress
                                WHERE user_id = u.id AND completed_at IS NOT NULL) AS lessons_done,
                               s.pro_until, s.paid_vnd
                        """
                                + USERS
                                + " ORDER BY u.id DESC LIMIT :limit OFFSET :offset")
                .param("now", now.atOffset(ZoneOffset.UTC))
                .param("query", query)
                .param("filter", filter.name())
                .param("limit", limit)
                .param("offset", offset)
                .query(AdminUserResponse.class)
                .list();
    }

    public long countUsers(Instant now, String query, AdminUserFilter filter) {
        return jdbc.sql("SELECT count(*) " + USERS)
                .param("now", now.atOffset(ZoneOffset.UTC))
                .param("query", query)
                .param("filter", filter.name())
                .query(Long.class)
                .single();
    }

    private static LocalDate today(Instant now) {
        return LocalDate.ofInstant(now, BillingService.ZONE);
    }
}
