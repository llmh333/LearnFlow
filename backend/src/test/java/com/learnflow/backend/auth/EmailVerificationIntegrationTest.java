package com.learnflow.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

import com.learnflow.backend.auth.domain.EmailCodePurpose;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.request.VerifyEmailRequest;
import com.learnflow.backend.auth.dto.request.VerifyResetCodeRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;

/** Email verification over real HTTP and Postgres; the mailer is mocked to read the code. */
class EmailVerificationIntegrationTest extends AbstractIntegrationTest {

    private static final String REQUEST = "/api/v1/auth/email-verification/request";
    private static final String CONFIRM = "/api/v1/auth/email-verification/confirm";

    @LocalServerPort private int port;
    @MockitoBean private EmailCodeMailer mailer;

    private RestTestClient client;
    private String email;
    private AuthResponse session;

    @BeforeEach
    void setUp() {
        client = RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
        email = "verify-" + System.nanoTime() + "@example.com";
        session =
                client.post()
                        .uri("/api/v1/auth/register")
                        .body(
                                new RegisterRequest(
                                        email,
                                        "password123",
                                        "password123",
                                        "Tester",
                                        "Asia/Ho_Chi_Minh"))
                        .exchange()
                        .expectBody(AuthResponse.class)
                        .returnResult()
                        .getResponseBody();
    }

    private RestTestClient.ResponseSpec confirm(String code) {
        return client.post()
                .uri(CONFIRM)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + session.token())
                .body(new VerifyEmailRequest(code))
                .exchange();
    }

    @Test
    void theEmailedCodeVerifiesTheAddress_andOnlyForThisPurpose() {
        assertThat(session.user().emailVerified()).isFalse();
        client.post()
                .uri(REQUEST)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + session.token())
                .exchange()
                .expectStatus()
                .isAccepted();
        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
        verify(mailer)
                .sendAfterCommit(
                        eq(EmailCodePurpose.VERIFY_EMAIL),
                        eq(email),
                        anyString(),
                        captor.capture(),
                        any());
        String code = captor.getValue();

        // It must not open the password reset.
        client.post()
                .uri("/api/v1/auth/password-reset/verify")
                .body(new VerifyResetCodeRequest(email, code))
                .exchange()
                .expectStatus()
                .isBadRequest();
        confirm(code.equals("000000") ? "111111" : "000000")
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.code")
                .exists();
        confirm(code)
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.emailVerified")
                .isEqualTo(true);
    }

    @Test
    void needsASession() {
        client.post().uri(REQUEST).exchange().expectStatus().isUnauthorized();
    }
}
