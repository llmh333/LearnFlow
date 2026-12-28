package com.learnflow.backend.ai.provider;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.anything;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.learnflow.backend.ai.AIProperties;
import com.learnflow.backend.ai.AiTokenUsageService;
import com.learnflow.backend.ai.domain.AiOperation;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

class GroqAIProviderTest {

    private static final ConversationRequest REQUEST =
            new ConversationRequest("en", null, "A1", List.of(), "hello", "");

    private final AiTokenUsageService tokenUsage = mock(AiTokenUsageService.class);
    private final GroqAIProvider provider =
            new GroqAIProvider(
                    new AIProperties("groq", null, null, "test", "test-model", 5, 20),
                    new ObjectMapper(),
                    tokenUsage);
    private final StringBuilder reply = new StringBuilder();
    private MockRestServiceServer server;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        ReflectionTestUtils.setField(provider, "restClient", builder.build());
    }

    @Test
    void streamConversation_httpError_retriesOnceThenFails() {
        server.expect(ExpectedCount.twice(), anything())
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS).body("{\"error\":{}}"));

        assertThatThrownBy(() -> provider.streamConversation(REQUEST, reply::append, () -> {}))
                .isInstanceOf(AIProviderException.class);
        server.verify();
    }

    @Test
    void streamConversation_errorEventMidReply_fails() {
        server.expect(anything())
                .andRespond(
                        withSuccess(
                                """
                                data: {"choices":[{"delta":{"content":"Hi"}}]}

                                data: {"error":{"message":"over capacity"}}
                                """,
                                MediaType.TEXT_EVENT_STREAM));

        assertThatThrownBy(() -> provider.streamConversation(REQUEST, reply::append, () -> {}))
                .isInstanceOf(AIProviderException.class);
    }

    @Test
    void streamConversation_deliversOnlyTheAnswerNotTheReasoning() {
        server.expect(jsonPath("$.max_tokens").value(AIPrompts.CONVERSATION_MAX_TOKENS))
                .andRespond(
                        withSuccess(
                                """
                                data: {"choices":[{"delta":{"reasoning":"The user greets"}}]}

                                data: {"choices":[{"delta":{"content":"Hi!"}}]}

                                data: [DONE]
                                """,
                                MediaType.TEXT_EVENT_STREAM));

        provider.streamConversation(REQUEST, reply::append, () -> {});

        assertThat(reply).hasToString("Hi!");
    }

    @Test
    void streamConversation_recordsTheUsageOfTheLastChunk() {
        server.expect(jsonPath("$.stream_options.include_usage").value(true))
                .andRespond(
                        withSuccess(
                                """
                                data: {"choices":[{"delta":{"content":"Hi!"}}]}

                                data: {"choices":[],"x_groq":{"usage":{"prompt_tokens":812,"completion_tokens":44}}}

                                data: [DONE]
                                """,
                                MediaType.TEXT_EVENT_STREAM));

        provider.streamConversation(REQUEST, reply::append, () -> {});

        verify(tokenUsage).record("test-model", AiOperation.CONVERSATION, 812, 44);
    }

    @Test
    void explainGrammar_recordsTheUsageOfTheResponse() {
        server.expect(anything())
                .andRespond(
                        withSuccess(
                                """
                                {"choices":[{"message":{"content":"ok"}}],
                                 "usage":{"prompt_tokens":300,"completion_tokens":120}}
                                """,
                                MediaType.APPLICATION_JSON));

        provider.explainGrammar(new GrammarExplainRequest("en", "why?", "A1", ""));

        verify(tokenUsage).record("test-model", AiOperation.GRAMMAR_EXPLAIN, 300, 120);
    }
}
