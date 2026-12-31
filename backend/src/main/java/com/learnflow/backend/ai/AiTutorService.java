package com.learnflow.backend.ai;

import com.learnflow.backend.ai.context.AIContextBuilder;
import com.learnflow.backend.ai.context.LearnerContext;
import com.learnflow.backend.ai.domain.AIConversation;
import com.learnflow.backend.ai.domain.AIMessage;
import com.learnflow.backend.ai.domain.AiFeature;
import com.learnflow.backend.ai.dto.request.ConversationMessageRequest;
import com.learnflow.backend.ai.dto.response.ConversationDetailResponse;
import com.learnflow.backend.ai.dto.response.ConversationListItemResponse;
import com.learnflow.backend.ai.dto.response.ConversationMessageItem;
import com.learnflow.backend.ai.dto.response.ConversationMessageResponse;
import com.learnflow.backend.ai.dto.response.ConversationSummaryResponse;
import com.learnflow.backend.ai.dto.response.ScenarioResponse;
import com.learnflow.backend.ai.dto.response.SentenceCorrectionApiResponse;
import com.learnflow.backend.ai.dto.response.SuggestedVocabularyResponse;
import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.ai.provider.AIProviderException;
import com.learnflow.backend.ai.provider.ConversationRequest;
import com.learnflow.backend.ai.provider.ConversationSummary;
import com.learnflow.backend.ai.provider.ConversationSummaryRequest;
import com.learnflow.backend.ai.provider.ConversationTurn;
import com.learnflow.backend.ai.provider.ExampleGenerationRequest;
import com.learnflow.backend.ai.provider.GrammarExplainRequest;
import com.learnflow.backend.ai.provider.SentenceCorrection;
import com.learnflow.backend.ai.provider.SentenceCorrectionRequest;
import com.learnflow.backend.auth.domain.User;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.language.LanguageService;
import com.learnflow.backend.language.domain.Language;
import com.learnflow.backend.learning.GrammarBookService;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.LearningService.DoneUnit;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.mistake.MistakeService.AiFound;
import com.learnflow.backend.mistake.dto.response.MistakeResponse;
import jakarta.persistence.EntityManager;
import java.text.Normalizer;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Orchestrates AI Tutor requests: builds a bounded {@link LearnerContext}, calls {@link
 * AIProvider}, and persists conversation turns. Never touches {@code srs} beyond what {@link
 * AIContextBuilder} already reads — this service itself has no SRS dependency at all, so it
 * structurally cannot write a review schedule.
 *
 * <p>Every method takes {@code userId} first and every conversation lookup is ownership-checked
 * (see decision D18) so one account can never read or continue another account's conversation.
 */
/**
 * No class-level transaction on purpose: AI calls take seconds and the prod pool has 3 connections,
 * so each flow is read/write (short transaction) → AI call (none) → save (short).
 */
@Service
public class AiTutorService {

    private static final Logger log = LoggerFactory.getLogger(AiTutorService.class);

    /** Every reply resends the history, so it is what a long conversation costs most. */
    static final int MAX_HISTORY_CHARS = 3000;

    private static final String CONVERSATION_MODE = "CONVERSATION";

    /** Scenario code of a conversation about a finished unit (D67). */
    static final String UNIT_SCENARIO = "UNIT";

    private final AIProvider aiProvider;
    private final AIContextBuilder contextBuilder;
    private final LanguageService languageService;
    private final AIConversationRepository conversationRepository;
    private final AIMessageRepository messageRepository;
    private final EntityManager entityManager;
    private final AiUsageService usageService;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final LearningService learningService;
    private final GrammarBookService grammarBookService;
    private final MistakeService mistakeService;

    public AiTutorService(
            AIProvider aiProvider,
            AIContextBuilder contextBuilder,
            LanguageService languageService,
            AIConversationRepository conversationRepository,
            AIMessageRepository messageRepository,
            EntityManager entityManager,
            AiUsageService usageService,
            TransactionTemplate tx,
            Clock clock,
            LearningService learningService,
            GrammarBookService grammarBookService,
            MistakeService mistakeService) {
        this.aiProvider = aiProvider;
        this.contextBuilder = contextBuilder;
        this.languageService = languageService;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.entityManager = entityManager;
        this.usageService = usageService;
        this.tx = tx;
        this.clock = clock;
        this.learningService = learningService;
        this.grammarBookService = grammarBookService;
        this.mistakeService = mistakeService;
    }

    /**
     * Answers a grammar question (D66), optionally about one grammar point and/or one of the
     * learner's own mistakes. Both are checked before the quota is charged: unknown → 404.
     */
    public String explainGrammar(
            Long userId, String languageCode, String question, String grammarKey, Long mistakeId) {
        StringBuilder focus = new StringBuilder();
        if (grammarKey != null) {
            GrammarItemResponse g = grammarBookService.get(userId, grammarKey).grammar();
            focus.append("The question is about this grammar point:\n")
                    .append(g.pattern())
                    .append(" (")
                    .append(g.meaningVi())
                    .append(")\n")
                    .append(g.explanationVi() == null ? "" : g.explanationVi() + "\n");
            g.examples().forEach(e -> focus.append("Example: ").append(sentence(e)).append('\n'));
        }
        if (mistakeId != null) {
            focus.append("The question is about this mistake of the learner:\n")
                    .append(describe(mistakeService.get(userId, mistakeId)))
                    .append('\n');
        }
        return countedCall(
                userId,
                AiFeature.GRAMMAR_EXPLAIN,
                () -> {
                    LearnerContext context = contextBuilder.build(userId, languageCode);
                    GrammarExplainRequest request =
                            new GrammarExplainRequest(
                                    languageCode,
                                    question,
                                    context.currentLevel(),
                                    (focus + "\n" + context.render()).strip());
                    return nonBlankReply(() -> aiProvider.explainGrammar(request));
                });
    }

    /**
     * Runs one learner request against the quota (D97): 429 before anything happens when none is
     * left, and counted only when {@code call} returns, so any failure is free for the learner.
     */
    private <T> T countedCall(Long userId, AiFeature feature, Supplier<T> call) {
        usageService.reserve(userId);
        try {
            T result = call.get();
            usageService.charge(userId, feature);
            return result;
        } finally {
            usageService.release(userId);
        }
    }

    /** The providers turn a missing JSON field into the text "null". */
    private static void requireText(String value) {
        if (value == null || value.isBlank() || "null".equals(value)) {
            throw new AIProviderException("AI answer is missing required text");
        }
    }

    private static String sentence(SentenceItemResponse s) {
        return s.text() + (s.translationVi() == null ? "" : " = " + s.translationVi());
    }

    private static String describe(MistakeResponse m) {
        if (m.original() != null) {
            return "Wrote: %s / Correct: %s%s"
                    .formatted(
                            m.original(),
                            m.corrected(),
                            m.explanation() == null ? "" : " / Note: " + m.explanation());
        }
        String what = m.sentence() != null ? sentence(m.sentence()) : m.kana().character();
        return "Got wrong in a %s exercise: %s".formatted(m.skill(), what);
    }

    public List<String> generateExamples(Long userId, String languageCode, String word) {
        return countedCall(
                userId,
                AiFeature.EXAMPLES,
                () -> {
                    LearnerContext context = contextBuilder.build(userId, languageCode);
                    List<String> examples =
                            aiProvider.generateExamples(
                                    new ExampleGenerationRequest(
                                            languageCode, word, context.currentLevel()));
                    if (examples.isEmpty()) {
                        throw new AIProviderException("AI returned no examples");
                    }
                    examples.forEach(AiTutorService::requireText);
                    return examples;
                });
    }

    public SentenceCorrectionApiResponse correctSentence(
            Long userId, String languageCode, String text) {
        return countedCall(
                userId,
                AiFeature.SENTENCE_CORRECTION,
                () -> correctSentenceUncounted(userId, languageCode, text));
    }

    private SentenceCorrectionApiResponse correctSentenceUncounted(
            Long userId, String languageCode, String text) {
        LearnerContext context = contextBuilder.build(userId, languageCode);
        SentenceCorrection correction =
                aiProvider.correctSentence(
                        new SentenceCorrectionRequest(languageCode, text, context.currentLevel()));

        requireText(correction.corrected());

        boolean mistake = !comparable(correction.corrected()).equals(comparable(text));
        return new SentenceCorrectionApiResponse(
                correction.corrected(),
                correction.explanation(),
                mistake ? correction.category() : null,
                mistake ? correction.topic() : null);
    }

    /**
     * Case, end punctuation, spacing and the curly quotes or full-width forms a model likes to
     * write are not mistakes. Marks inside a sentence stay: "its" and "it's" differ.
     */
    private static String comparable(String sentence) {
        return Normalizer.normalize(sentence, Normalizer.Form.NFKC)
                .replaceAll("[‘’]", "'")
                .replace('‐', '-')
                .replaceAll("\\s+", " ")
                .replaceAll("^ |[\\p{P}\\s]+$", "")
                .toLowerCase(Locale.ROOT);
    }

    /**
     * Starts ({@code conversationId} null) or continues a conversation. A {@value #UNIT_SCENARIO}
     * conversation needs {@code unitKey}, a unit the learner finished (else 400).
     */
    public ConversationMessageResponse sendMessage(
            Long userId,
            Long conversationId,
            String languageCode,
            String scenario,
            String unitKey,
            String message) {
        if (conversationId == null && UNIT_SCENARIO.equals(scenario)) {
            if (unitKey == null || unitKey.isBlank()) {
                throw new BadRequestException("unitKey", "Required for a unit conversation");
            }
            learningService.doneUnit(userId, unitKey);
        }
        return countedCall(
                userId,
                AiFeature.CONVERSATION,
                () ->
                        sendMessageUncounted(
                                userId, conversationId, languageCode, scenario, unitKey, message));
    }

    private ConversationMessageResponse sendMessageUncounted(
            Long userId,
            Long conversationId,
            String languageCode,
            String scenario,
            String unitKey,
            String message) {
        Turn turn =
                tx.execute(status -> {
                    AIConversation conversation =
                            conversationId != null
                                    ? findConversationOrThrow(userId, conversationId)
                                    : startConversation(
                                            userId,
                                            languageCode,
                                            scenario,
                                            UNIT_SCENARIO.equals(scenario) ? unitKey : null);
                    return beginTurn(userId, conversation, message);
                });
        String reply = nonBlankReply(() -> aiProvider.continueConversation(turn.request(message)));
        saveAssistantMessage(turn.conversationId(), reply);
        return new ConversationMessageResponse(turn.conversationId(), reply);
    }

    /**
     * A saved conversation turn holding one quota request, waiting for its reply to be streamed.
     */
    @FunctionalInterface
    public interface PreparedStream {
        /** Calls the AI and passes each reply fragment to {@code onDelta}; saves the full reply. */
        void stream(Consumer<String> onDelta);
    }

    /**
     * Reserves one quota request, checks ownership and saves the user's message, then returns the
     * AI call still to run, which must be run once: it counts or frees the request (D97). Call this
     * on the request thread so 404 / 429 reach the client as real HTTP errors before the SSE
     * response is committed. Requires an existing conversation — the first message still goes
     * through {@link #sendMessage} to establish the conversation id.
     */
    public PreparedStream prepareStream(Long userId, Long conversationId, String message) {
        if (message.length() > ConversationMessageRequest.MAX_MESSAGE) {
            throw new BadRequestException(
                    "message",
                    "Must be at most %d characters"
                            .formatted(ConversationMessageRequest.MAX_MESSAGE));
        }
        usageService.reserve(userId);
        Turn turn;
        try {
            turn =
                    tx.execute(status ->
                            beginTurn(
                                    userId,
                                    findConversationOrThrow(userId, conversationId),
                                    message));
        } catch (RuntimeException e) {
            usageService.release(userId);
            throw e;
        }
        return onDelta -> {
            try {
                String reply =
                        nonBlankReply(() -> {
                            StringBuilder fullReply = new StringBuilder();
                            aiProvider.streamConversation(
                                    turn.request(message),
                                    delta -> {
                                        fullReply.append(delta);
                                        onDelta.accept(delta);
                                    },
                                    () -> {});
                            return fullReply.toString();
                        });
                saveAssistantMessage(turn.conversationId(), reply);
                usageService.charge(userId, AiFeature.CONVERSATION);
            } finally {
                usageService.release(userId);
            }
        };
    }

    /**
     * Asks once more when the model answers with nothing; an empty reply is never saved or counted.
     */
    private static String nonBlankReply(Supplier<String> call) {
        String reply = call.get();
        if (reply.isBlank()) {
            log.warn("AI returned an empty reply, asking once more");
            reply = call.get();
        }
        if (reply.isBlank()) {
            throw new AIProviderException("AI returned an empty reply twice");
        }
        return reply;
    }

    /** {@link #prepareStream} and the stream in one call. */
    public void streamMessage(
            Long userId, Long conversationId, String message, Consumer<String> onDelta) {
        prepareStream(userId, conversationId, message).stream(onDelta);
    }

    public ConversationSummaryResponse endConversation(Long userId, Long conversationId) {
        record Pending(
                ConversationSummaryResponse ended,
                String language,
                List<ConversationTurn> history,
                Map<String, Long> grammarIds) {}
        Pending pending =
                tx.execute(status -> {
                    AIConversation conversation = findConversationOrThrow(userId, conversationId);
                    if (conversation.getEndedAt() != null) {
                        return new Pending(
                                ConversationSummaryResponse.alreadyEnded(conversation),
                                null,
                                null,
                                null);
                    }
                    String language = languageOf(conversation);
                    return new Pending(
                            null,
                            language,
                            historyOf(conversation),
                            contextBuilder.build(userId, language).knownGrammar().stream()
                                    .collect(
                                            Collectors.toMap(
                                                    GrammarItemResponse::key,
                                                    GrammarItemResponse::id,
                                                    (a, b) -> a)));
                });
        if (pending.ended() != null) {
            return pending.ended();
        }

        return countedCall(
                userId,
                AiFeature.CONVERSATION_SUMMARY,
                () ->
                        summarize(
                                userId,
                                conversationId,
                                pending.language(),
                                pending.history(),
                                pending.grammarIds()));
    }

    private ConversationSummaryResponse summarize(
            Long userId,
            Long conversationId,
            String language,
            List<ConversationTurn> history,
            Map<String, Long> grammarIds) {
        ConversationSummary summary =
                aiProvider.summarizeConversation(
                        new ConversationSummaryRequest(
                                language, history, List.copyOf(grammarIds.keySet())));

        requireText(summary.overview());

        Instant endedAt =
                tx.execute(status -> {
                    AIConversation conversation = findConversationOrThrow(userId, conversationId);
                    conversation.setSummary(renderSummaryText(summary));
                    conversation.setEndedAt(Instant.now(clock));
                    // D67: a key outside the list sent to the AI is dropped, not trusted.
                    mistakeService.recordAiMistakes(
                            userId,
                            language,
                            summary.mistakes().stream()
                                    .map(m ->
                                            new AiFound(
                                                    m.grammarKey() == null
                                                            ? null
                                                            : grammarIds.get(m.grammarKey()),
                                                    m.original(),
                                                    m.corrected(),
                                                    m.explanation()))
                                    .toList(),
                            conversation.getEndedAt());
                    return conversation.getEndedAt();
                });

        List<SuggestedVocabularyResponse> suggestedVocabulary =
                summary.newVocabulary().stream()
                        .map(v -> new SuggestedVocabularyResponse(v.word(), v.meaningVietnamese()))
                        .toList();

        return new ConversationSummaryResponse(
                conversationId,
                summary.overview(),
                summary.mistakes(),
                suggestedVocabulary,
                summary.betterExpressions(),
                summary.grammarProblems(),
                endedAt);
    }

    /**
     * What the AI call needs, captured inside the transaction so nothing lazy is touched after it.
     */
    private record Turn(
            Long conversationId,
            String language,
            String scenario,
            List<ConversationTurn> history,
            String level,
            String context) {

        ConversationRequest request(String message) {
            return new ConversationRequest(language, scenario, level, history, message, context);
        }
    }

    private Turn beginTurn(Long userId, AIConversation conversation, String message) {
        // Read before saving: the providers add the new message themselves.
        List<ConversationTurn> history = recent(historyOf(conversation));
        appendUserMessage(conversation, message);
        String language = languageOf(conversation);
        LearnerContext context = contextBuilder.build(userId, language);
        String scenario = conversation.getScenario();
        String unitContext = "";
        if (conversation.getUnitKey() != null) {
            DoneUnit unit = learningService.doneUnit(userId, conversation.getUnitKey());
            // A closing assessment (D123) teaches nothing of its own: any everyday scene fits it.
            boolean assessment = unit.words().isEmpty() && unit.grammar().isEmpty();
            scenario =
                    assessment
                            ? "a short everyday scene"
                            : "a short everyday scene using the unit \"" + unit.title() + "\"";
            unitContext = assessment ? "" : unitContext(unit);
        }
        return new Turn(
                conversation.getId(),
                language,
                scenario,
                history,
                context.currentLevel(),
                (unitContext + "\n" + context.render()).strip());
    }

    /** What a unit conversation should practise (D67): the unit's words and grammar. */
    static String unitContext(DoneUnit unit) {
        StringBuilder text = new StringBuilder("Build the scene around this unit's content.\n");
        text.append("Unit words: ")
                .append(
                        unit.words().stream()
                                .map(AiTutorService::word)
                                .distinct()
                                .collect(Collectors.joining(", ")))
                .append("\nUnit grammar: ")
                .append(
                        unit.grammar().stream()
                                .map(GrammarItemResponse::pattern)
                                .distinct()
                                .collect(Collectors.joining(", ")))
                .append('\n');
        return text.toString();
    }

    private static String word(WordItemResponse w) {
        return w.written() == null ? w.reading() : w.written() + " (" + w.reading() + ")";
    }

    private void saveAssistantMessage(Long conversationId, String reply) {
        tx.executeWithoutResult(status ->
                messageRepository.save(
                        new AIMessage(
                                entityManager.getReference(AIConversation.class, conversationId),
                                "ASSISTANT",
                                reply,
                                Instant.now(clock))));
    }

    @Transactional(readOnly = true)
    public List<ConversationListItemResponse> listConversations(Long userId) {
        return conversationRepository.findAllByUser_IdOrderByStartedAtDesc(userId).stream()
                .map(ConversationListItemResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ConversationDetailResponse getConversation(Long userId, Long conversationId) {
        AIConversation conversation = findConversationOrThrow(userId, conversationId);
        List<ConversationMessageItem> messages =
                messagesOf(conversationId).map(ConversationMessageItem::from).toList();
        return ConversationDetailResponse.from(conversation, messages);
    }

    /**
     * Deletes one of the user's conversations; its messages go with it (ON DELETE CASCADE). AI
     * calls already counted against today's quota stay counted.
     */
    @Transactional
    public void deleteConversation(Long userId, Long conversationId) {
        conversationRepository.delete(findConversationOrThrow(userId, conversationId));
    }

    @Transactional(readOnly = true)
    public List<ScenarioResponse> scenarios(String languageCode) {
        return ScenarioCatalog.forLanguage(languageCode);
    }

    AIConversation findConversationOrThrow(Long userId, Long id) {
        return conversationRepository
                .findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new NotFoundException("Conversation not found: " + id));
    }

    private AIConversation startConversation(
            Long userId, String languageCode, String scenario, String unitKey) {
        Language language = languageService.getByCode(languageCode);
        User userRef = entityManager.getReference(User.class, userId);
        AIConversation conversation =
                new AIConversation(
                        userRef,
                        language,
                        CONVERSATION_MODE,
                        scenario,
                        unitKey,
                        Instant.now(clock));
        return conversationRepository.save(conversation);
    }

    private void appendUserMessage(AIConversation conversation, String message) {
        messageRepository.save(new AIMessage(conversation, "USER", message, Instant.now(clock)));
    }

    private List<ConversationTurn> historyOf(AIConversation conversation) {
        return messagesOf(conversation.getId())
                .map(m ->
                        new ConversationTurn(m.getRole().toLowerCase(Locale.ROOT), m.getContent()))
                .toList();
    }

    /**
     * The latest turns within {@value #MAX_HISTORY_CHARS} characters, oldest first (D117). Starts
     * with the learner, which Claude and Gemini require.
     */
    static List<ConversationTurn> recent(List<ConversationTurn> history) {
        int from = history.size();
        int chars = 0;
        for (int i = history.size() - 1; i >= 0; i--) {
            chars += history.get(i).content().length();
            if (chars > MAX_HISTORY_CHARS) {
                break;
            }
            if ("user".equals(history.get(i).role())) {
                from = i;
            }
        }
        return history.subList(from, history.size());
    }

    /** Skips the empty replies that were saved before {@link #nonBlankReply} existed. */
    private Stream<AIMessage> messagesOf(Long conversationId) {
        return messageRepository.findByConversation_IdOrderByCreatedAtAsc(conversationId).stream()
                .filter(m -> !m.getContent().isBlank());
    }

    private String renderSummaryText(ConversationSummary summary) {
        StringBuilder text = new StringBuilder(summary.overview());
        if (!summary.mistakes().isEmpty()) {
            text.append("\n\nMistakes:\n");
            summary.mistakes()
                    .forEach(m ->
                            text.append(
                                    "- %s: %s -> %s (%s)\n"
                                            .formatted(
                                                    m.topic(),
                                                    m.original(),
                                                    m.corrected(),
                                                    m.explanation())));
        }
        if (!summary.newVocabulary().isEmpty()) {
            text.append("\nNew vocabulary: ")
                    .append(
                            summary.newVocabulary().stream()
                                    .map(v -> "%s (%s)".formatted(v.word(), v.meaningVietnamese()))
                                    .reduce((a, b) -> a + ", " + b)
                                    .orElse(""));
        }
        if (!summary.betterExpressions().isEmpty()) {
            text.append("\n\nBetter expressions: ")
                    .append(String.join(", ", summary.betterExpressions()));
        }
        if (!summary.grammarProblems().isEmpty()) {
            text.append("\n\nGrammar to review: ")
                    .append(String.join(", ", summary.grammarProblems()));
        }
        return text.toString();
    }

    private String languageOf(AIConversation conversation) {
        return conversation.getLanguage() == null ? null : conversation.getLanguage().getCode();
    }
}
