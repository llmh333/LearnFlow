package com.learnflow.backend.practice;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.client.RestTestClient;

/** Practice sessions over the shipped N5 content (drafts are imported in the test profile). */
class PracticeIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                "practice-" + System.nanoTime() + "@example.com",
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
    }

    private PracticeResponse session(String token, String skill) {
        return client().get()
                .uri("/api/v1/practice/" + skill)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(PracticeResponse.class)
                .returnResult()
                .getResponseBody();
    }

    @Test
    void withoutToken_is401_andUnknownSkill_is400() {
        client().get().uri("/api/v1/practice/SPEAKING").exchange().expectStatus().isUnauthorized();
        client().get()
                .uri("/api/v1/practice/SINGING")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + register())
                .exchange()
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.skill")
                .exists();
    }

    @Test
    void newUser_hasNothingToPractise() {
        assertThat(session(register(), "SPEAKING").sentences()).isEmpty();
    }

    @Test
    void afterN5_practisesUnscoredSentencesFirst() {
        String token = register();
        client().post()
                .uri("/api/v1/learning/courses/ja.course.n5/test-out")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("score", 95))
                .exchange()
                .expectStatus()
                .isOk();

        PracticeResponse first = session(token, "SPEAKING");
        assertThat(first.sentences()).hasSize(5);
        Long practised = first.sentences().getFirst().id();
        client().post()
                .uri("/api/v1/learning/skill-attempts")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(
                        Map.of(
                                "attempts",
                                List.of(
                                        Map.of(
                                                "skill",
                                                "SPEAKING",
                                                "sentenceId",
                                                practised,
                                                "score",
                                                100))))
                .exchange()
                .expectStatus()
                .isNoContent();

        assertThat(session(token, "SPEAKING").sentences())
                .extracting(s -> s.id())
                .doesNotContain(practised);
        assertThat(session(token, "listening").sentences().getFirst().id()).isEqualTo(practised);
    }
}
