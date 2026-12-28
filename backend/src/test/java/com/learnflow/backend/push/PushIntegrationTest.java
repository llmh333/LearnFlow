package com.learnflow.backend.push;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import com.learnflow.backend.push.dto.request.SubscribePushRequest;
import com.learnflow.backend.push.dto.request.UnsubscribePushRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.client.RestTestClient;

class PushIntegrationTest extends AbstractIntegrationTest {

    private static final String P256DH =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";

    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;

    private RestTestClient client;
    private String endpoint;

    @BeforeEach
    void setUp() {
        client = RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
        endpoint = "https://fcm.googleapis.com/fcm/send/" + System.nanoTime();
    }

    private String register() {
        String email = "push-" + System.nanoTime() + "@example.com";
        return client.post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                email, "password123", "password123", "T", "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody()
                .token();
    }

    private RestTestClient.ResponseSpec post(String token, String uri, Object body) {
        return client.post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange();
    }

    private int rows() {
        return jdbc.queryForObject(
                "select count(*) from push_subscription where endpoint = ?",
                Integer.class,
                endpoint);
    }

    @Test
    void subscribe_thenUnsubscribe_onlyByTheOwner() {
        String token = register();
        SubscribePushRequest request = new SubscribePushRequest(endpoint, P256DH, AUTH);
        post(token, "/api/v1/push/subscribe", request).expectStatus().isNoContent();
        post(token, "/api/v1/push/subscribe", request).expectStatus().isNoContent();
        assertThat(rows()).isEqualTo(1);

        UnsubscribePushRequest unsubscribe = new UnsubscribePushRequest(endpoint);
        post(register(), "/api/v1/push/unsubscribe", unsubscribe).expectStatus().isNoContent();
        assertThat(rows()).isEqualTo(1);
        post(token, "/api/v1/push/unsubscribe", unsubscribe).expectStatus().isNoContent();
        assertThat(rows()).isZero();
    }

    @Test
    void refusesAnUnknownHostAndAnonymousCalls() {
        post(
                        register(),
                        "/api/v1/push/subscribe",
                        new SubscribePushRequest("https://localhost/x", P256DH, AUTH))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.endpoint")
                .exists();
        client.get().uri("/api/v1/push").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void config_hasNoKeyWhenPushIsNotSetUp() {
        client.get()
                .uri("/api/v1/push")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + register())
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.publicKey")
                .hasJsonPath();
    }
}
