package com.learnflow.backend.ai.api.v1;

import com.learnflow.backend.ai.AiTutorService;
import com.learnflow.backend.ai.AiUsageService;
import com.learnflow.backend.ai.dto.request.ConversationMessageRequest;
import com.learnflow.backend.ai.dto.request.ExampleGenerationApiRequest;
import com.learnflow.backend.ai.dto.request.GrammarExplainApiRequest;
import com.learnflow.backend.ai.dto.request.SentenceCorrectionApiRequest;
import com.learnflow.backend.ai.dto.response.AiUsageResponse;
import com.learnflow.backend.ai.dto.response.ConversationDetailResponse;
import com.learnflow.backend.ai.dto.response.ConversationListItemResponse;
import com.learnflow.backend.ai.dto.response.ConversationMessageResponse;
import com.learnflow.backend.ai.dto.response.ConversationSummaryResponse;
import com.learnflow.backend.ai.dto.response.ExamplesResponse;
import com.learnflow.backend.ai.dto.response.GrammarExplainResponse;
import com.learnflow.backend.ai.dto.response.ScenarioResponse;
import com.learnflow.backend.ai.dto.response.SentenceCorrectionApiResponse;
import com.learnflow.backend.common.web.ApiPaths;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping(ApiPaths.V1.Ai.BASE)
public class AiTutorController {

    private static final Logger log = LoggerFactory.getLogger(AiTutorController.class);

    /**
     * Personal single-user app — a handful of concurrent virtual threads is plenty for streaming
     * replies.
     */
    private final ExecutorService streamingExecutor = Executors.newVirtualThreadPerTaskExecutor();

    private final AiTutorService aiTutorService;
    private final AiUsageService aiUsageService;

    public AiTutorController(AiTutorService aiTutorService, AiUsageService aiUsageService) {
        this.aiTutorService = aiTutorService;
        this.aiUsageService = aiUsageService;
    }

    @GetMapping(ApiPaths.V1.Ai.USAGE)
    public AiUsageResponse usage(@AuthenticationPrincipal Long userId) {
        return aiUsageService.current(userId);
    }

    @PostMapping(ApiPaths.V1.Ai.GRAMMAR_EXPLAIN)
    public GrammarExplainResponse explainGrammar(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody GrammarExplainApiRequest request) {
        return new GrammarExplainResponse(
                aiTutorService.explainGrammar(
                        userId,
                        request.languageCode(),
                        request.question(),
                        request.grammarKey(),
                        request.mistakeId()));
    }

    @PostMapping(ApiPaths.V1.Ai.EXAMPLES_GENERATE)
    public ExamplesResponse generateExamples(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody ExampleGenerationApiRequest request) {
        return new ExamplesResponse(
                aiTutorService.generateExamples(userId, request.languageCode(), request.word()));
    }

    @PostMapping(ApiPaths.V1.Ai.SENTENCE_CORRECT)
    public SentenceCorrectionApiResponse correctSentence(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody SentenceCorrectionApiRequest request) {
        return aiTutorService.correctSentence(userId, request.languageCode(), request.text());
    }

    @GetMapping(ApiPaths.V1.Ai.SCENARIOS)
    public List<ScenarioResponse> scenarios(@RequestParam String language) {
        return aiTutorService.scenarios(language);
    }

    @PostMapping(ApiPaths.V1.Ai.CONVERSATION_START)
    public ConversationMessageResponse startConversation(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody ConversationMessageRequest request) {
        return aiTutorService.sendMessage(
                userId,
                null,
                request.languageCode(),
                request.scenario(),
                request.unitKey(),
                request.message());
    }

    @PostMapping(ApiPaths.V1.Ai.CONVERSATION_MESSAGE)
    public ConversationMessageResponse continueConversation(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id,
            @Valid @RequestBody ConversationMessageRequest request) {
        return aiTutorService.sendMessage(
                userId,
                id,
                request.languageCode(),
                request.scenario(),
                request.unitKey(),
                request.message());
    }

    /**
     * Streams an existing conversation's reply as SSE. Requires an already-started conversation
     * (use {@link #continueConversation} for the first message) — the frontend can't set an
     * Authorization header on a native EventSource, so it consumes this via fetch()+ReadableStream
     * instead, which still works with a GET + Bearer header.
     *
     * <p>Ownership, quota and saving the user's message happen <em>synchronously</em> on the
     * request thread, so 404 / 429 come back as normal ProblemDetail responses. Only the AI call
     * runs on the background executor; {@code userId} is captured by the closure, so that thread
     * never needs a security context.
     */
    @GetMapping(value = ApiPaths.V1.Ai.CONVERSATION_STREAM, produces = "text/event-stream")
    public SseEmitter streamMessage(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long id,
            @RequestParam String message) {
        AiTutorService.PreparedStream prepared = aiTutorService.prepareStream(userId, id, message);

        SseEmitter emitter = new SseEmitter(65_000L);
        streamingExecutor.execute(() -> {
            try {
                prepared.stream(delta -> {
                    try {
                        emitter.send(SseEmitter.event().data(delta));
                    } catch (IOException | IllegalStateException e) {
                        // Client went away (later sends hit a completed emitter); let the reply
                        // finish and be saved.
                        log.debug("SSE client disconnected: {}", e.getMessage());
                    }
                });
                emitter.complete();
            } catch (Exception e) {
                log.warn("Streaming AI reply failed: {}", e.getMessage());
                emitter.completeWithError(e);
            }
        });
        return emitter;
    }

    @PostMapping(ApiPaths.V1.Ai.CONVERSATION_END)
    public ConversationSummaryResponse endConversation(
            @AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return aiTutorService.endConversation(userId, id);
    }

    @GetMapping(ApiPaths.V1.Ai.CONVERSATIONS)
    public List<ConversationListItemResponse> conversations(@AuthenticationPrincipal Long userId) {
        return aiTutorService.listConversations(userId);
    }

    @GetMapping(ApiPaths.V1.Ai.CONVERSATION)
    public ConversationDetailResponse conversation(
            @AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return aiTutorService.getConversation(userId, id);
    }

    @DeleteMapping(ApiPaths.V1.Ai.CONVERSATION)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteConversation(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        aiTutorService.deleteConversation(userId, id);
    }
}
