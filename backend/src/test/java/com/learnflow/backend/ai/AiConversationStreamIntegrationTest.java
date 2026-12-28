package com.learnflow.backend.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.dto.response.ConversationDetailResponse;
import com.learnflow.backend.ai.dto.response.ConversationMessageItem;
import com.learnflow.backend.ai.dto.response.ConversationMessageResponse;
import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.ai.provider.ConversationRequest;
import com.learnflow.backend.ai.provider.ConversationTurn;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;

/**
 * The SSE reply finishes on an async dispatch. If security rejects that dispatch, the response is
 * cut off after the reply text was sent and the browser sees a network error instead of a finished
 * stream — the chat then dropped the learner's own message.
 */
class AiConversationStreamIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;

    @MockitoBean private AIProvider aiProvider;

    private RestTestClient client;
    private String token;

    @BeforeEach
    void setUp() {
        client = RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
        token =
                client.post()
                        .uri("/api/v1/auth/register")
                        .body(
                                new RegisterRequest(
                                        "stream-" + System.nanoTime() + "@example.com",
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

    @Test
    void streamedReply_completesCleanlyAndKeepsBothTurns() {
        when(aiProvider.continueConversation(any())).thenReturn("こんにちは！");
        doAnswer(
                        invocation -> {
                            Consumer<String> onDelta = invocation.getArgument(1);
                            Runnable onComplete = invocation.getArgument(2);
                            onDelta.accept("いいですね");
                            onDelta.accept("。");
                            onComplete.run();
                            return null;
                        })
                .when(aiProvider)
                .streamConversation(any(), any(), any());
        Long conversationId = startConversation();

        // SSE responses carry no charset; read raw bytes and decode as UTF-8 like the browser.
        byte[] raw =
                client.get()
                        .uri(
                                "/api/v1/ai/conversation/{id}/stream?message={m}",
                                conversationId,
                                "ラーメンが好きです")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(byte[].class)
                        .returnResult()
                        .getResponseBody();
        String body = new String(raw, StandardCharsets.UTF_8);

        assertThat(body).contains("data:いいですね").contains("data:。");
        // The new message travels once, as userMessage, not again inside the history.
        ArgumentCaptor<ConversationRequest> request =
                ArgumentCaptor.forClass(ConversationRequest.class);
        verify(aiProvider).streamConversation(request.capture(), any(), any());
        assertThat(request.getValue().userMessage()).isEqualTo("ラーメンが好きです");
        assertThat(request.getValue().history())
                .extracting(ConversationTurn::content)
                .containsExactly("こんにちは", "こんにちは！");
        ConversationDetailResponse detail =
                client.get()
                        .uri("/api/v1/ai/conversations/{id}", conversationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(ConversationDetailResponse.class)
                        .returnResult()
                        .getResponseBody();
        assertThat(detail.messages())
                .extracting(ConversationMessageItem::role, ConversationMessageItem::content)
                .containsExactly(
                        org.assertj.core.groups.Tuple.tuple("USER", "こんにちは"),
                        org.assertj.core.groups.Tuple.tuple("ASSISTANT", "こんにちは！"),
                        org.assertj.core.groups.Tuple.tuple("USER", "ラーメンが好きです"),
                        org.assertj.core.groups.Tuple.tuple("ASSISTANT", "いいですね。"));
    }

    @Test
    void streamWithoutToken_returns401() {
        client.get()
                .uri("/api/v1/ai/conversation/{id}/stream?message={m}", 1L, "hi")
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    @Test
    void streamOnSomeoneElsesConversation_returns404() {
        client.get()
                .uri("/api/v1/ai/conversation/{id}/stream?message={m}", Long.MAX_VALUE, "hi")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isNotFound();
    }

    private Long startConversation() {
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
