package com.learnflow.backend.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.dto.response.ConversationListItemResponse;
import com.learnflow.backend.ai.dto.response.ConversationMessageResponse;
import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;

class AiConversationDeleteIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;

    @MockitoBean private AIProvider aiProvider;

    private RestTestClient client;

    @BeforeEach
    void setUp() {
        client = RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
        when(aiProvider.continueConversation(any())).thenReturn("こんにちは！");
    }

    @Test
    void delete_removesTheConversationAndItsMessages() {
        String token = register("delete-own");
        Long id = startConversation(token);

        client.delete()
                .uri("/api/v1/ai/conversations/{id}", id)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isNoContent();

        client.get()
                .uri("/api/v1/ai/conversations/{id}", id)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isNotFound();
        List<ConversationListItemResponse> list =
                client.get()
                        .uri("/api/v1/ai/conversations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(
                                new ParameterizedTypeReference<
                                        List<ConversationListItemResponse>>() {})
                        .returnResult()
                        .getResponseBody();
        assertThat(list)
                .extracting(ConversationListItemResponse::conversationId)
                .doesNotContain(id);
    }

    @Test
    void delete_someoneElsesConversation_returns404AndKeepsIt() {
        String owner = register("delete-owner");
        String other = register("delete-other");
        Long id = startConversation(owner);

        client.delete()
                .uri("/api/v1/ai/conversations/{id}", id)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + other)
                .exchange()
                .expectStatus()
                .isNotFound();

        client.get()
                .uri("/api/v1/ai/conversations/{id}", id)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner)
                .exchange()
                .expectStatus()
                .isOk();
    }

    @Test
    void delete_withoutToken_returns401() {
        client.delete()
                .uri("/api/v1/ai/conversations/{id}", 1L)
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    private String register(String prefix) {
        return client.post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                prefix + "-" + System.nanoTime() + "@example.com",
                                "password123",
                                "password123",
                                "Tester",
                                "Asia/Ho_Chi_Minh"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(AuthResponse.class)
                .returnResult()
                .getResponseBody()
                .token();
    }

    private Long startConversation(String token) {
        return client.post()
                .uri("/api/v1/ai/conversation/message")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(Map.of("languageCode", "ja", "message", "こんにちは"))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody(ConversationMessageResponse.class)
                .returnResult()
                .getResponseBody()
                .conversationId();
    }
}
