package com.learnflow.backend.billing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.CourseResponse.UnitResponse;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.transaction.support.TransactionTemplate;

/** The plans while the sale is open, on the shipped content. */
@TestPropertySource(
        properties = {
            "app.billing.starts-at=2026-01-01T00:00:00+07:00",
            "app.billing.free-weekly-ai=2",
            "app.billing.pro-weekly-ai=3"
        })
class BillingIntegrationTest extends AbstractIntegrationTest {

    private static final String A2 = "/api/v1/learning/courses/en.course.a2";
    private static final String A2_LESSON = "/api/v1/learning/lessons/en.a2.u01.l01";

    @LocalServerPort private int port;
    @MockitoBean private AIProvider aiProvider;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private TransactionTemplate tx;
    @Autowired private BillingProperties properties;
    @Autowired private CurriculumService curriculumService;

    private final String email = "billing-" + System.nanoTime() + "@example.com";
    private String token;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    @BeforeEach
    void register() {
        token =
                client().post()
                        .uri("/api/v1/auth/register")
                        .body(
                                new RegisterRequest(
                                        email,
                                        "password123",
                                        "password123",
                                        "Learner",
                                        "Asia/Ho_Chi_Minh"))
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(AuthResponse.class)
                        .returnResult()
                        .getResponseBody()
                        .token();
        when(aiProvider.explainGrammar(any())).thenReturn("explanation");
    }

    private void expectGet(String uri, int status) {
        client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isEqualTo(status);
    }

    private void expectPost(String uri, Object body, int status) {
        client().post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange()
                .expectStatus()
                .isEqualTo(status);
    }

    private Map<String, Object> get(String uri) {
        return client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(new ParameterizedTypeReference<Map<String, Object>>() {})
                .returnResult()
                .getResponseBody();
    }

    /** Runs scripts/grant-pro.sql the way psql does and returns the new period, if any. */
    private List<Map<String, Object>> grant(String to, int months, String reference)
            throws IOException {
        String sql = Files.readString(Path.of("..", "scripts", "grant-pro.sql"));
        String insert =
                sql.substring(sql.indexOf("INSERT"), sql.indexOf(";", sql.indexOf("INSERT")))
                        .replace(":'email'", "'" + to + "'")
                        .replace(":'months'", "'" + months + "'")
                        .replace(":'reference'", "'" + reference + "'");
        assertThat(sql).contains("SET LOCAL timezone = 'Asia/Ho_Chi_Minh';");
        return tx.execute(status -> {
            jdbc.execute("SET LOCAL timezone = 'Asia/Ho_Chi_Minh'");
            return jdbc.queryForList(insert);
        });
    }

    private void ask(int status) {
        expectPost(
                "/api/v1/ai/grammar/explain",
                Map.of("languageCode", "ja", "question", "は và が khác nhau thế nào?"),
                status);
    }

    @Test
    void planWithoutAToken_returns401() {
        client().get().uri("/api/v1/billing/plan").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void paidLessons_openWithProAndCloseWhenItEnds() throws IOException {
        assertThat(get("/api/v1/billing/plan").get("proUntil")).isNull();
        expectGet(A2_LESSON, 403);
        expectPost(A2_LESSON + "/complete", Map.of("score", 90), 403);
        expectGet(A2 + "/units/en.a2.u01/test", 403);
        expectPost(A2 + "/units/en.a2.u01/test-out", Map.of("score", 100), 403);
        expectGet(A2 + "/test", 403);
        expectPost(A2 + "/test-out", Map.of("score", 100), 403);
        // Free units are still open.
        expectGet("/api/v1/learning/lessons/en.a1.u01.l01", 200);

        assertThat(grant(" " + email.toUpperCase(), 1, "FT-" + email)).hasSize(1);
        assertThat(get("/api/v1/billing/plan").get("proUntil")).isNotNull();
        expectGet(A2_LESSON, 200);
        expectPost(A2_LESSON + "/complete", Map.of("score", 90), 200);

        jdbc.update(
                "UPDATE subscription SET starts_at = now() - interval '2 days', ends_at = now()"
                        + " WHERE reference = ?",
                "FT-" + email);
        assertThat(get("/api/v1/billing/plan").get("proUntil")).isNull();
        expectGet(A2_LESSON, 200);
        expectGet("/api/v1/learning/lessons/en.a2.u01.l02", 403);
    }

    @Test
    void whoStudiedA2BeforeTheSale_keepsIt() {
        jdbc.update(
                "INSERT INTO lesson_progress (user_id, lesson_id, status, started_at, completed_at,"
                    + " score) SELECT u.id, l.id, 'COMPLETED', '2025-12-01T00:00:00Z',"
                    + " '2025-12-01T00:00:00Z', 90 FROM app_user u, lesson l WHERE u.email = ? AND"
                    + " l.content_key = 'en.a2.u01.l01'",
                email);

        expectGet("/api/v1/learning/lessons/en.a2.u01.l02", 200);
    }

    @Test
    void aRenewalIsAddedToTheCurrentPeriod_andAPaymentGrantsOnce() throws IOException {
        jdbc.update(
                "INSERT INTO subscription (user_id, starts_at, ends_at, reference, created_at)"
                        + " SELECT id, now(), '2099-01-31T00:30:00+07:00', ?, now() FROM app_user"
                        + " WHERE email = ?",
                "FIRST-" + email,
                email);

        grant(email, 1, "SECOND-" + email);

        // The last day of February in Vietnam, not in UTC.
        assertThat(
                        OffsetDateTime.parse((String) get("/api/v1/billing/plan").get("proUntil"))
                                .toInstant())
                .isEqualTo(Instant.parse("2099-02-27T17:30:00Z"));
        assertThatThrownBy(() -> grant(email, 1, "SECOND-" + email))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThat(grant("nobody@example.com", 1, "THIRD-" + email)).isEmpty();
    }

    @Test
    void aiIsCountedPerWeek_andProKeepsTheCount() throws IOException {
        assertThat(get("/api/v1/ai/usage").get("resetsAt")).isNull();
        ask(200);
        Object reset = get("/api/v1/ai/usage").get("resetsAt");
        ask(200);
        ask(429);
        // The window starts at the first answer and does not move with the next ones.
        assertThat(get("/api/v1/ai/usage"))
                .containsEntry("used", 2)
                .containsEntry("limit", 2)
                .containsEntry("weekly", true)
                .containsEntry("resetsAt", reset);
        assertThat(Instant.parse((String) reset))
                .isBetween(
                        Instant.now().plus(Duration.ofDays(7)).minusSeconds(60),
                        Instant.now().plus(Duration.ofDays(7)));

        grant(email, 1, "AI-" + email);
        ask(200);
        ask(429);

        jdbc.update(
                "UPDATE ai_usage_week SET started_at = now() - interval '7 days' WHERE user_id ="
                        + " (SELECT id FROM app_user WHERE email = ?)",
                email);
        assertThat(get("/api/v1/ai/usage")).containsEntry("used", 0).containsEntry("limit", 3);
        ask(200);
        assertThat(get("/api/v1/ai/usage")).containsEntry("used", 1);
    }

    /** A free learner alone must never reach the number of lessons that keeps a course free. */
    @Test
    void courseLimits_matchTheShippedCourses() {
        assertThat(properties.courses()).hasSize(5);
        properties
                .courses()
                .forEach((key, limits) -> {
                    List<UnitResponse> units = curriculumService.getCourse(key).units();
                    int free =
                            units.stream()
                                    .limit(limits.freeUnits())
                                    .mapToInt(u -> u.lessons().size())
                                    .sum();
                    int all = units.stream().mapToInt(u -> u.lessons().size()).sum();
                    assertThat(limits.freeUnits()).isLessThan(units.size());
                    assertThat(limits.keepFreeLessons()).as(key).isGreaterThan(free);
                    assertThat(limits.keepFreeLessons()).as(key).isLessThanOrEqualTo(all / 2 + 1);
                });
    }
}
