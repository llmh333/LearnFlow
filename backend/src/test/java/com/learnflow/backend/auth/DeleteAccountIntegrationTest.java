package com.learnflow.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.DeleteAccountRequest;
import com.learnflow.backend.auth.dto.request.LoginRequest;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.feedback.domain.FeedbackCategory;
import com.learnflow.backend.feedback.dto.request.CreateFeedbackRequest;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

/** Feedback and self-service account deletion, over real HTTP and Postgres. */
class DeleteAccountIntegrationTest extends AbstractIntegrationTest {

    private static final String PASSWORD = "password123";

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private RestTestClient client;
    private String email;
    private AuthResponse session;

    @BeforeEach
    void setUp() {
        client = RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
        email = "del-" + System.nanoTime() + "@example.com";
        session =
                client.post()
                        .uri("/api/v1/auth/register")
                        .body(
                                new RegisterRequest(
                                        email, PASSWORD, PASSWORD, "Tester", "Asia/Ho_Chi_Minh"))
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(AuthResponse.class)
                        .returnResult()
                        .getResponseBody();
    }

    private RestTestClient.ResponseSpec post(String uri, Object body) {
        return client.post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + session.token())
                .body(body)
                .exchange();
    }

    @Test
    void feedback_isStored_andInvalidOrAnonymousOnesAreRefused() {
        CreateFeedbackRequest valid =
                new CreateFeedbackRequest(FeedbackCategory.BUG, "Nút bị che", "/today");
        post("/api/v1/feedback", valid).expectStatus().isNoContent();
        assertThat(count("feedback")).isEqualTo(1);

        post("/api/v1/feedback", new CreateFeedbackRequest(FeedbackCategory.BUG, " ", null))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.message")
                .exists();
        client.post()
                .uri("/api/v1/feedback")
                .body(valid)
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    @Test
    void deleteAccount_erasesEveryRowOfTheUser_andTheLoginStopsWorking() {
        post("/api/v1/feedback", new CreateFeedbackRequest(FeedbackCategory.IDEA, "Hi", null))
                .expectStatus()
                .isNoContent();
        jdbc.update(
                "INSERT INTO ai_conversation (user_id, language_id, mode, started_at)"
                        + " SELECT ?, id, 'CONVERSATION', now() FROM language LIMIT 1",
                session.user().id());

        post("/api/v1/auth/delete-account", new DeleteAccountRequest(PASSWORD))
                .expectStatus()
                .isNoContent()
                .expectHeader()
                .value(
                        HttpHeaders.SET_COOKIE,
                        cookie ->
                                assertThat(cookie)
                                        .startsWith("refresh_token=;")
                                        .contains("Max-Age=0"));

        List<String> tables =
                jdbc.queryForList(
                        "SELECT table_name FROM information_schema.columns"
                                + " WHERE table_schema = 'public' AND column_name = 'user_id'",
                        String.class);
        assertThat(tables).contains("ai_conversation", "feedback", "user_profile");
        assertThat(tables).allSatisfy(table -> assertThat(count(table)).isZero());
        client.post()
                .uri("/api/v1/auth/login")
                .body(new LoginRequest(email, PASSWORD))
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    @Test
    void deleteAccount_wrongPasswordOrNoToken_changesNothing() {
        post("/api/v1/auth/delete-account", new DeleteAccountRequest("wrong-password1"))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.password")
                .exists();
        client.post()
                .uri("/api/v1/auth/delete-account")
                .body(new DeleteAccountRequest(PASSWORD))
                .exchange()
                .expectStatus()
                .isUnauthorized();
        assertThat(count("user_profile")).isEqualTo(1);
    }

    private long count(String table) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM " + table + " WHERE user_id = ?",
                Long.class,
                session.user().id());
    }
}
