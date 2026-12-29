package com.learnflow.backend.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.ai.provider.AIProviderException;
import com.learnflow.backend.ai.provider.ConversationSummary;
import com.learnflow.backend.ai.provider.SentenceCorrection;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;

@TestPropertySource(properties = "app.ai.daily-quota=2")
class AiQuotaIntegrationTest extends AbstractIntegrationTest {

    private static final Map<String, String> QUESTION =
            Map.of("languageCode", "ja", "question", "は và が khác nhau thế nào?");

    @LocalServerPort private int port;

    @MockitoBean private AIProvider aiProvider;

    @Test
    void callBeyondTheDailyQuota_returns429AndUsageShowsIt() {
        when(aiProvider.explainGrammar(any())).thenReturn("explanation");
        RestTestClient client = client();
        String token = register(client);
        expectUsage(client, token, 0);
        for (int i = 0; i < 2; i++) {
            client.post()
                    .uri("/api/v1/ai/grammar/explain")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .body(QUESTION)
                    .exchange()
                    .expectStatus()
                    .isOk();
            expectUsage(client, token, i + 1);
        }
        client.post()
                .uri("/api/v1/ai/grammar/explain")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(QUESTION)
                .exchange()
                .expectStatus()
                .isEqualTo(429)
                .expectBody()
                .jsonPath("$.detail")
                .value(d -> assertThat((String) d).contains("Daily AI limit of 2"));
        // The rejected call is not counted.
        expectUsage(client, token, 2);
    }

    @Test
    void tooLongInput_isRejectedBeforeTheAiAndNotCounted() {
        RestTestClient client = client();
        String token = register(client);

        for (var c :
                List.of(
                        List.of("/api/v1/ai/grammar/explain", "question", 500),
                        List.of("/api/v1/ai/examples/generate", "word", 50),
                        List.of("/api/v1/ai/sentence/correct", "text", 500),
                        List.of("/api/v1/ai/conversation/message", "message", 300))) {
            String tooLong = "水".repeat((int) c.get(2) + 1);
            post(
                    client,
                    token,
                    (String) c.get(0),
                    Map.of("languageCode", "ja", (String) c.get(1), tooLong),
                    400);
        }
        // Rejected before the conversation is even looked up.
        client.get()
                .uri("/api/v1/ai/conversation/1/stream?message={m}", "水".repeat(301))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isBadRequest();

        verifyNoInteractions(aiProvider);
        expectUsage(client, token, 0);
    }

    @Test
    void failedOrInvalidAnswers_areNotCounted() {
        RestTestClient client = client();
        String token = register(client);
        when(aiProvider.explainGrammar(any()))
                .thenThrow(new AIProviderException("down"))
                .thenReturn("", "");
        when(aiProvider.generateExamples(any())).thenReturn(List.of());
        when(aiProvider.correctSentence(any()))
                .thenReturn(new SentenceCorrection("null", "null", "null", "null"));
        when(aiProvider.continueConversation(any()))
                .thenReturn("Hello!")
                .thenThrow(new AIProviderException("down"));
        doAnswer(
                        invocation -> {
                            Consumer<String> onDelta = invocation.getArgument(1);
                            onDelta.accept("Hal");
                            throw new AIProviderException("cut off");
                        })
                .when(aiProvider)
                .streamConversation(any(), any(), any());
        when(aiProvider.summarizeConversation(any()))
                .thenReturn(
                        new ConversationSummary("", List.of(), List.of(), List.of(), List.of()));

        // More failures than the quota of 2, so a leaked reservation would show up as a 429.
        post(client, token, "/api/v1/ai/grammar/explain", QUESTION, 502);
        post(client, token, "/api/v1/ai/grammar/explain", QUESTION, 502);
        post(
                client,
                token,
                "/api/v1/ai/examples/generate",
                Map.of("languageCode", "ja", "word", "水"),
                502);
        post(
                client,
                token,
                "/api/v1/ai/sentence/correct",
                Map.of("languageCode", "ja", "text", "水のむ"),
                502);
        expectUsage(client, token, 0);

        Map<String, String> hello = Map.of("languageCode", "ja", "message", "こんにちは");
        post(client, token, "/api/v1/ai/conversation/message", hello, 200);
        expectUsage(client, token, 1);
        post(client, token, "/api/v1/ai/conversation/message", hello, 502);
        Long id =
                ((Number)
                                client.get()
                                        .uri("/api/v1/ai/conversations")
                                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                                        .exchange()
                                        .expectBody(Map[].class)
                                        .returnResult()
                                        .getResponseBody()[0]
                                        .get("conversationId"))
                        .longValue();
        try {
            client.get()
                    .uri("/api/v1/ai/conversation/{id}/stream?message=hi", id)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .exchange()
                    .expectBody(byte[].class)
                    .returnResult();
        } catch (RuntimeException e) {
            // The stream is cut off on purpose.
        }
        post(client, token, "/api/v1/ai/conversation/" + id + "/end", Map.of(), 502);
        expectUsage(client, token, 1);

        // The last request is still there to use.
        doReturn("explanation").when(aiProvider).explainGrammar(any());
        post(client, token, "/api/v1/ai/grammar/explain", QUESTION, 200);
        expectUsage(client, token, 2);
    }

    @Test
    void parallelCalls_cannotPassTheQuota() throws Exception {
        RestTestClient client = client();
        String token = register(client);
        CountDownLatch bothRunning = new CountDownLatch(2);
        CountDownLatch finish = new CountDownLatch(1);
        when(aiProvider.explainGrammar(any()))
                .thenAnswer(invocation -> {
                    bothRunning.countDown();
                    finish.await(10, TimeUnit.SECONDS);
                    return "explanation";
                });
        try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 2; i++) {
                pool.submit(() -> post(client, token, "/api/v1/ai/grammar/explain", QUESTION, 200));
            }
            assertThat(bothRunning.await(10, TimeUnit.SECONDS)).isTrue();
            post(client, token, "/api/v1/ai/grammar/explain", QUESTION, 429);
            finish.countDown();
        }
        expectUsage(client, token, 2);
    }

    @Test
    void usageWithoutAToken_returns401() {
        RestTestClient.bindToServer()
                .baseUrl("http://localhost:" + port)
                .build()
                .get()
                .uri("/api/v1/ai/usage")
                .exchange()
                .expectStatus()
                .isUnauthorized();
    }

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private static String register(RestTestClient client) {
        return client.post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                "quota-" + System.nanoTime() + "@example.com",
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

    private static void post(
            RestTestClient client, String token, String uri, Object body, int status) {
        client.post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange()
                .expectStatus()
                .isEqualTo(status);
    }

    private void expectUsage(RestTestClient client, String token, int used) {
        client.get()
                .uri("/api/v1/ai/usage")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.used")
                .isEqualTo(used)
                .jsonPath("$.limit")
                .isEqualTo(2);
    }
}
