package com.learnflow.backend.exam;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.billing.BillingService;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.exam.dto.response.ExamAttemptResponse;
import com.learnflow.backend.exam.dto.response.ExamResponse;
import com.learnflow.backend.exam.dto.response.ExamSummaryResponse;
import com.learnflow.backend.exam.engine.ExamPaper.Question;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;

/** The shipped N5 exam while the sale is open. */
@TestPropertySource(properties = "app.billing.starts-at=2026-01-01T00:00:00+07:00")
class ExamIntegrationTest extends AbstractIntegrationTest {

    private static final String EXAMS = "/api/v1/exams";
    private static final String N5 = EXAMS + "/ja.exam.n5.1";

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private BillingService billingService;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register(boolean pro) {
        String email = "exam-" + System.nanoTime() + "@example.com";
        String token =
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
        if (pro) {
            Long id =
                    jdbc.queryForObject(
                            "SELECT id FROM app_user WHERE email = ?", Long.class, email);
            billingService.grantPro(id, 1, 59_000, email);
        }
        return token;
    }

    private RestTestClient.ResponseSpec get(String token, String uri) {
        return client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange();
    }

    private RestTestClient.ResponseSpec submit(String token, Object body) {
        return client().post()
                .uri(N5 + "/attempts")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange();
    }

    private static <T> T body(RestTestClient.ResponseSpec response, Class<T> type) {
        return response.expectStatus().isOk().expectBody(type).returnResult().getResponseBody();
    }

    @Test
    void withoutAToken_returns401() {
        client().get().uri(EXAMS).exchange().expectStatus().isUnauthorized();
        client().get().uri(N5).exchange().expectStatus().isUnauthorized();
    }

    @Test
    void withoutPro_theExamIsListedButLocked() {
        String token = register(false);
        ExamSummaryResponse[] exams = body(get(token, EXAMS), ExamSummaryResponse[].class);
        assertThat(exams).singleElement().matches(ExamSummaryResponse::locked);
        get(token, N5).expectStatus().isForbidden();
        get(token, EXAMS + "/ja.exam.none").expectStatus().isNotFound();
    }

    @Test
    void aFinishedExam_isScoredAndKeptForThatLearnerOnly() {
        String token = register(true);
        ExamResponse exam = body(get(token, N5), ExamResponse.class);
        assertThat(exam.attempts()).isEmpty();
        List<Integer> right = exam.paper().questions().stream().map(Question::answer).toList();

        ExamAttemptResponse attempt =
                body(
                        submit(
                                token,
                                Map.of(
                                        "answers",
                                        right,
                                        "listening",
                                        true,
                                        "durationSeconds",
                                        3000)),
                        ExamAttemptResponse.class);
        assertThat(attempt.languageScore()).isEqualTo(120);
        assertThat(attempt.listeningScore()).isEqualTo(60);
        assertThat(attempt.passed()).isTrue();

        assertThat(body(get(token, N5), ExamResponse.class).attempts())
                .singleElement()
                .satisfies(a -> assertThat(a.answers()).isEqualTo(right));
        ExamSummaryResponse[] exams = body(get(token, EXAMS), ExamSummaryResponse[].class);
        assertThat(exams[0].locked()).isFalse();
        assertThat(exams[0].last().id()).isEqualTo(attempt.id());
        assertThat(body(get(register(true), N5), ExamResponse.class).attempts()).isEmpty();
    }

    @Test
    void answersThatDoNotFit_return400() {
        String token = register(true);
        submit(token, Map.of("answers", List.of(1), "listening", true, "durationSeconds", 1))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.answers")
                .exists();
        submit(
                        token,
                        Map.of(
                                "answers",
                                Collections.nCopies(67, 9),
                                "listening",
                                true,
                                "durationSeconds",
                                1))
                .expectStatus()
                .isBadRequest();
        submit(token, Map.of("listening", true, "durationSeconds", 1))
                .expectStatus()
                .isBadRequest();
    }
}
