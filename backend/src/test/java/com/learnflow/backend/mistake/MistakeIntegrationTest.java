package com.learnflow.backend.mistake;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.mistake.dto.response.DueMistakesResponse;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

/** The mistake book over practice sessions (D60–D62). */
class MistakeIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        String token =
                client().post()
                        .uri("/api/v1/auth/register")
                        .body(
                                new RegisterRequest(
                                        "mistake-" + System.nanoTime() + "@example.com",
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
        client().post()
                .uri("/api/v1/learning/courses/ja.course.n5/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 95))
                .exchange()
                .expectStatus()
                .isOk();
        return token;
    }

    private RestTestClient.ResponseSpec get(String token, String uri) {
        return client().get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange();
    }

    private DueMistakesResponse due(String token) {
        return get(token, "/api/v1/mistakes/due")
                .expectStatus()
                .isOk()
                .expectBody(DueMistakesResponse.class)
                .returnResult()
                .getResponseBody();
    }

    private void answer(String token, Long sentenceId, int score) {
        client().post()
                .uri("/api/v1/practice/sessions")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(
                        Map.of(
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "LISTENING",
                                                "sentenceId",
                                                sentenceId,
                                                "score",
                                                score))))
                .exchange()
                .expectStatus()
                .isNoContent();
    }

    /** Moves the open mistake back so it is due today (there is no clock control here). */
    private void makeDue(Long sentenceId) {
        jdbc.update(
                "update mistake set due_on = current_date - 1"
                        + " where sentence_id = ? and resolved_at is null",
                sentenceId);
    }

    @Test
    void withoutToken_is401() {
        client().get().uri("/api/v1/mistakes").exchange().expectStatus().isUnauthorized();
        client().get().uri("/api/v1/mistakes/due").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void unknownStatus_is400WithErrors() {
        get(register(), "/api/v1/mistakes?status=all")
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.status")
                .exists();
    }

    @Test
    void wrongAnswer_isDueTomorrow_fixedTwiceOnDueDays_thenResolved() {
        String token = register();
        String other = register();
        Long sentence =
                get(token, "/api/v1/practice/listening")
                        .expectStatus()
                        .isOk()
                        .expectBody(PracticeResponse.class)
                        .returnResult()
                        .getResponseBody()
                        .sentences()
                        .getFirst()
                        .id();

        answer(token, sentence, 20);
        get(token, "/api/v1/mistakes")
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.totalElements")
                .isEqualTo(1)
                .jsonPath("$.content[0].skill")
                .isEqualTo("LISTENING")
                .jsonPath("$.content[0].sentence.id")
                .isEqualTo(sentence)
                .jsonPath("$.content[0].fixes")
                .isEqualTo(0);
        get(other, "/api/v1/mistakes").expectBody().jsonPath("$.totalElements").isEqualTo(0);
        assertThat(due(token).totalDue()).isZero();

        // Right before it is due counts for nothing.
        answer(token, sentence, 100);
        get(token, "/api/v1/mistakes").expectBody().jsonPath("$.content[0].fixes").isEqualTo(0);

        makeDue(sentence);
        DueMistakesResponse dueNow = due(token);
        assertThat(dueNow.totalDue()).isEqualTo(1);
        assertThat(dueNow.mistakes().getFirst().sentence().id()).isEqualTo(sentence);
        get(token, "/api/v1/learning/today")
                .expectBody()
                .jsonPath("$.steps[?(@.kind == 'REVIEW')].mistakeCount")
                .isEqualTo(List.of(1));

        answer(token, sentence, 100);
        get(token, "/api/v1/mistakes").expectBody().jsonPath("$.content[0].fixes").isEqualTo(1);
        assertThat(due(token).totalDue()).isZero();

        makeDue(sentence);
        answer(token, sentence, 90);
        get(token, "/api/v1/mistakes").expectBody().jsonPath("$.totalElements").isEqualTo(0);
        get(token, "/api/v1/mistakes?status=resolved")
                .expectBody()
                .jsonPath("$.totalElements")
                .isEqualTo(1)
                .jsonPath("$.content[0].resolvedAt")
                .exists();
    }
}
