package com.learnflow.backend.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.dto.response.ConversationMessageResponse;
import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.ai.provider.ConversationMistake;
import com.learnflow.backend.ai.provider.ConversationRequest;
import com.learnflow.backend.ai.provider.ConversationSummary;
import com.learnflow.backend.ai.provider.ConversationSummaryRequest;
import com.learnflow.backend.ai.provider.GrammarExplainRequest;
import com.learnflow.backend.auth.dto.request.RegisterRequest;
import com.learnflow.backend.auth.dto.response.AuthResponse;
import com.learnflow.backend.common.AbstractIntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;

/** D65–D67: learner context in prompts, grammar/mistake questions, unit conversations. */
class AiContextIntegrationTest extends AbstractIntegrationTest {

    @LocalServerPort private int port;

    @MockitoBean private AIProvider aiProvider;

    private RestTestClient client() {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    private String register() {
        return client().post()
                .uri("/api/v1/auth/register")
                .body(
                        new RegisterRequest(
                                "ai-ctx-" + System.nanoTime() + "@example.com",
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

    private RestTestClient.ResponseSpec post(String token, String uri, Object body) {
        return client().post()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(body)
                .exchange();
    }

    private void finishN5(String token) {
        post(token, "/api/v1/learning/courses/ja.course.n5/test-out", Map.of("score", 95))
                .expectStatus()
                .isOk();
    }

    private Map<String, Object> explain(String grammarKey, Long mistakeId) {
        Map<String, Object> body = new HashMap<>();
        body.put("languageCode", "ja");
        body.put("question", "Giải thích đơn giản hơn");
        body.put("grammarKey", grammarKey);
        body.put("mistakeId", mistakeId);
        return body;
    }

    private Long startUnitConversation(String token) {
        return post(
                        token,
                        "/api/v1/ai/conversation/message",
                        Map.of(
                                "languageCode",
                                "ja",
                                "scenario",
                                "UNIT",
                                "unitKey",
                                "ja.n5.u01",
                                "message",
                                "こんにちは"))
                .expectStatus()
                .isOk()
                .expectBody(ConversationMessageResponse.class)
                .returnResult()
                .getResponseBody()
                .conversationId();
    }

    @Test
    void unitConversation_beforeTheUnitIsFinished_is400WithErrors() {
        post(
                        register(),
                        "/api/v1/ai/conversation/message",
                        Map.of(
                                "languageCode",
                                "ja",
                                "scenario",
                                "UNIT",
                                "unitKey",
                                "ja.n5.u01",
                                "message",
                                "こんにちは"))
                .expectStatus()
                .isBadRequest()
                .expectBody()
                .jsonPath("$.errors.unitKey")
                .exists();
    }

    @Test
    void unknownGrammarKey_is404() {
        post(register(), "/api/v1/ai/grammar/explain", explain("ja.grammar.nope", null))
                .expectStatus()
                .isNotFound();
    }

    @Test
    void unitConversation_usesTheUnit_andItsMistakesLandInTheBook_neverDue() {
        when(aiProvider.continueConversation(any())).thenReturn("こんにちは！");
        // Only the newest learned grammar is offered to the AI, so name whichever key it was
        // offered.
        String[] named = new String[1];
        when(aiProvider.summarizeConversation(any()))
                .thenAnswer(invocation -> {
                    named[0] =
                            ((ConversationSummaryRequest) invocation.getArgument(0))
                                    .grammarKeys()
                                    .get(0);
                    return new ConversationSummary(
                            "Tốt lắm!",
                            List.of(
                                    new ConversationMistake(
                                            "Grammar",
                                            "も",
                                            "わたしは がくせい です",
                                            "わたしも がくせい です",
                                            "dùng も",
                                            named[0]),
                                    new ConversationMistake(
                                            "Usage", "?", "a", "b", "x", "ja.grammar.invented")),
                            List.of(),
                            List.of(),
                            List.of());
                });
        String token = register();
        String other = register();
        finishN5(token);

        Long conversationId = startUnitConversation(token);

        ArgumentCaptor<ConversationRequest> turn =
                ArgumentCaptor.forClass(ConversationRequest.class);
        verify(aiProvider).continueConversation(turn.capture());
        // With N5 done the learner stands in N4, though the talk is about an N5 unit (D65, D124).
        assertThat(turn.getValue().currentLevel()).isEqualTo("N4");
        assertThat(turn.getValue().context())
                .contains("Unit words:")
                .contains("Grammar the learner has learned")
                // Only the newest grammar cards are listed, so which keys appear shifts as N5
                // grows.
                .contains("ja.grammar.");

        post(token, "/api/v1/ai/conversation/" + conversationId + "/end", Map.of())
                .expectStatus()
                .isOk();

        Map<String, Object> page =
                client().get()
                        .uri("/api/v1/mistakes?status=open")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .exchange()
                        .expectStatus()
                        .isOk()
                        .expectBody(Map.class)
                        .returnResult()
                        .getResponseBody();
        List<Map<String, Object>> open = castList(page.get("content"));
        assertThat(open)
                .hasSize(2)
                .allSatisfy(m -> {
                    assertThat(m.get("source")).isEqualTo("AI_CONVERSATION");
                    assertThat(m.get("dueOn")).isNull();
                });
        assertThat(open)
                .filteredOn(m -> "わたしは がくせい です".equals(m.get("original")))
                .singleElement()
                .satisfies(
                        m -> assertThat(castMap(m.get("grammar")).get("key")).isEqualTo(named[0]));
        assertThat(open)
                .filteredOn(m -> "a".equals(m.get("original")))
                .singleElement()
                .satisfies(m -> assertThat(m.get("grammar")).isNull());
        client().get()
                .uri("/api/v1/mistakes/due")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectBody()
                .jsonPath("$.totalDue")
                .isEqualTo(0);

        // D66: asking about the point and one's own mistake sends both to the AI.
        Long mistakeId =
                ((Number)
                                open.stream()
                                        .filter(m -> m.get("grammar") != null)
                                        .findFirst()
                                        .orElseThrow()
                                        .get("id"))
                        .longValue();
        when(aiProvider.explainGrammar(any())).thenReturn("Giải thích");
        post(token, "/api/v1/ai/grammar/explain", explain(named[0], mistakeId))
                .expectStatus()
                .isOk();
        ArgumentCaptor<GrammarExplainRequest> asked =
                ArgumentCaptor.forClass(GrammarExplainRequest.class);
        verify(aiProvider).explainGrammar(asked.capture());
        assertThat(asked.getValue().context())
                .contains("this grammar point")
                .contains("Wrote: わたしは がくせい です / Correct: わたしも がくせい です");

        // Another learner cannot ask about it.
        post(other, "/api/v1/ai/grammar/explain", explain(null, mistakeId))
                .expectStatus()
                .isNotFound();
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> castList(Object value) {
        return (List<Map<String, Object>>) value;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> castMap(Object value) {
        return (Map<String, Object>) value;
    }

    @Test
    void chineseUnitConversation_opensAfterTheCourseIsTestedOut_andPromptsInChinese() {
        when(aiProvider.continueConversation(any())).thenReturn("你好！");
        String token = register();
        post(
                        token,
                        "/api/v1/ai/conversation/message",
                        Map.of(
                                "languageCode",
                                "zh",
                                "scenario",
                                "UNIT",
                                "unitKey",
                                "zh.hsk1.u01",
                                "message",
                                "你好"))
                .expectStatus()
                .isBadRequest();

        post(token, "/api/v1/learning/courses/zh.course.hsk1/test-out", Map.of("score", 95))
                .expectStatus()
                .isOk();
        post(
                        token,
                        "/api/v1/ai/conversation/message",
                        Map.of(
                                "languageCode",
                                "zh",
                                "scenario",
                                "UNIT",
                                "unitKey",
                                "zh.hsk1.u01",
                                "message",
                                "你好"))
                .expectStatus()
                .isOk();

        ArgumentCaptor<ConversationRequest> request =
                ArgumentCaptor.forClass(ConversationRequest.class);
        verify(aiProvider).continueConversation(request.capture());
        assertThat(request.getValue().languageCode()).isEqualTo("zh");
    }
}
