package com.learnflow.backend.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.context.AIContextBuilder;
import com.learnflow.backend.ai.context.LearnerContext;
import com.learnflow.backend.ai.domain.AIConversation;
import com.learnflow.backend.ai.domain.AIMessage;
import com.learnflow.backend.ai.dto.response.ConversationMessageResponse;
import com.learnflow.backend.ai.dto.response.ConversationSummaryResponse;
import com.learnflow.backend.ai.dto.response.SentenceCorrectionApiResponse;
import com.learnflow.backend.ai.provider.AIProvider;
import com.learnflow.backend.ai.provider.AIProviderException;
import com.learnflow.backend.ai.provider.ConversationMistake;
import com.learnflow.backend.ai.provider.ConversationRequest;
import com.learnflow.backend.ai.provider.ConversationSummary;
import com.learnflow.backend.ai.provider.ConversationTurn;
import com.learnflow.backend.ai.provider.SentenceCorrection;
import com.learnflow.backend.ai.provider.SuggestedVocabulary;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.common.error.TooManyRequestsException;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.language.LanguageService;
import com.learnflow.backend.language.domain.Language;
import com.learnflow.backend.learning.GrammarBookService;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.mistake.MistakeService.AiFound;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@ExtendWith(MockitoExtension.class)
class AiTutorServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-01T00:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final Long USER_ID = 1L;

    @Mock private AIProvider aiProvider;
    @Mock private AIContextBuilder contextBuilder;
    @Mock private LanguageService languageService;
    @Mock private AIConversationRepository conversationRepository;
    @Mock private AIMessageRepository messageRepository;
    @Mock private EntityManager entityManager;
    @Mock private AiUsageService usageService;
    @Mock private PlatformTransactionManager transactionManager;
    @Mock private LearningService learningService;
    @Mock private GrammarBookService grammarBookService;
    @Mock private MistakeService mistakeService;

    private AiTutorService service;

    @BeforeEach
    void setUp() {
        service =
                new AiTutorService(
                        aiProvider,
                        contextBuilder,
                        languageService,
                        conversationRepository,
                        messageRepository,
                        entityManager,
                        usageService,
                        new TransactionTemplate(transactionManager),
                        FIXED_CLOCK,
                        learningService,
                        grammarBookService,
                        mistakeService);
    }

    @Test
    void explainGrammar_passesInferredLevelToProvider() {
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "B1"));
        when(aiProvider.explainGrammar(any())).thenReturn("Present perfect explanation");

        String explanation =
                service.explainGrammar(USER_ID, "en", "present perfect vs past simple", null, null);

        assertThat(explanation).isEqualTo("Present perfect explanation");
        var captor =
                org.mockito.ArgumentCaptor.forClass(
                        com.learnflow.backend.ai.provider.GrammarExplainRequest.class);
        verify(aiProvider).explainGrammar(captor.capture());
        assertThat(captor.getValue().currentLevel()).isEqualTo("B1");
        assertThat(captor.getValue().question()).isEqualTo("present perfect vs past simple");
    }

    @Test
    void correctSentence_whenTextChanges_alsoSuggestsCategoryAndTopic() {
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A2"));
        when(aiProvider.correctSentence(any()))
                .thenReturn(
                        new SentenceCorrection(
                                "I went home.", "Past tense needed.", "Grammar", "Past tense"));

        SentenceCorrectionApiResponse result =
                service.correctSentence(USER_ID, "en", "I go home yesterday.");

        assertThat(result.corrected()).isEqualTo("I went home.");
        assertThat(result.explanation()).isEqualTo("Past tense needed.");
        assertThat(result.suggestedCategory()).isEqualTo("Grammar");
        assertThat(result.suggestedTopic()).isEqualTo("Past tense");
    }

    @Test
    void correctSentence_whenTextUnchanged_doesNotSuggestAMistake() {
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A2"));
        when(aiProvider.correctSentence(any()))
                .thenReturn(new SentenceCorrection("I am fine.", "Already correct.", "Other", ""));

        SentenceCorrectionApiResponse result = service.correctSentence(USER_ID, "en", "I am fine.");

        assertThat(result.suggestedCategory()).isNull();
        assertThat(result.suggestedTopic()).isNull();
    }

    @ParameterizedTest
    @CsvSource(
            delimiter = '|',
            value = {
                "i don't work | I don’t work.",
                "Where are you | Where are you?",
                "我学习五分钟 | 我学习五分钟。",
                "ＡＢＣを 食べます。 | ABCを 食べます"
            })
    void correctSentence_typographyOnly_isNotAMistake(String written, String corrected) {
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A2"));
        when(aiProvider.correctSentence(any()))
                .thenReturn(new SentenceCorrection(corrected, "Câu đúng rồi.", "Other", ""));

        assertThat(service.correctSentence(USER_ID, "en", written).suggestedCategory()).isNull();
    }

    @Test
    void correctSentence_missingApostrophe_isAMistake() {
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A2"));
        when(aiProvider.correctSentence(any()))
                .thenReturn(
                        new SentenceCorrection(
                                "It's cold.", "Thiếu dấu nháy.", "Spelling", "Dấu nháy"));

        assertThat(service.correctSentence(USER_ID, "en", "Its cold.").suggestedCategory())
                .isEqualTo("Spelling");
    }

    @Test
    void recent_keepsTheLatestTurnsWithinTheCapAndStartsWithTheLearner() {
        ConversationTurn old = new ConversationTurn("user", "old");
        ConversationTurn oldReply = new ConversationTurn("assistant", "b".repeat(1000));
        ConversationTurn asked = new ConversationTurn("user", "c".repeat(1000));
        ConversationTurn reply = new ConversationTurn("assistant", "d".repeat(1000));

        // Exactly 3000 characters fit, but a history may not open with the assistant.
        assertThat(AiTutorService.recent(List.of(old, oldReply, asked, reply)))
                .containsExactly(asked, reply);
        assertThat(AiTutorService.recent(List.of(old, asked, reply)))
                .containsExactly(old, asked, reply);
        assertThat(AiTutorService.recent(List.of())).isEmpty();
    }

    @Test
    void sendMessage_noConversationId_createsNewConversation() {
        Language english = newLanguage("en", "English");
        when(languageService.getByCode("en")).thenReturn(english);
        when(conversationRepository.save(any(AIConversation.class)))
                .thenAnswer(inv -> inv.getArgument(0));
        when(messageRepository.findByConversation_IdOrderByCreatedAtAsc(any()))
                .thenReturn(List.of());
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A1"));
        when(aiProvider.continueConversation(any()))
                .thenReturn("Hello! How can I help you practice today?");

        ConversationMessageResponse response =
                service.sendMessage(USER_ID, null, "en", "daily chat", null, "Hi!");

        assertThat(response.reply()).isEqualTo("Hello! How can I help you practice today?");
        verify(conversationRepository).save(any(AIConversation.class));
        verify(messageRepository, org.mockito.Mockito.times(2)).save(any(AIMessage.class));
    }

    @Test
    void sendMessage_unknownConversationId_throwsNotFound() {
        when(conversationRepository.findByIdAndUser_Id(99L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.sendMessage(USER_ID, 99L, "en", null, null, "hi"))
                .isInstanceOf(NotFoundException.class);
        verify(aiProvider, never()).continueConversation(any());
    }

    @Test
    void streamMessage_deliversDeltasAndPersistsFullReplyOnComplete() {
        Language english = newLanguage("en", "English");
        AIConversation conversation = newConversation(english, 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));
        when(messageRepository.findByConversation_IdOrderByCreatedAtAsc(1L)).thenReturn(List.of());
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A1"));
        // Simulate the provider delivering "Hello" then " there!" then completing.
        org.mockito.Mockito.doAnswer(
                        invocation -> {
                            java.util.function.Consumer<String> onDelta = invocation.getArgument(1);
                            Runnable onComplete = invocation.getArgument(2);
                            onDelta.accept("Hello");
                            onDelta.accept(" there!");
                            onComplete.run();
                            return null;
                        })
                .when(aiProvider)
                .streamConversation(any(), any(), any());

        StringBuilder received = new StringBuilder();
        service.streamMessage(USER_ID, 1L, "Hi!", received::append);

        assertThat(received.toString()).isEqualTo("Hello there!");
        // 1 save for the user's message + 1 save for the fully-assembled assistant reply.
        verify(messageRepository, org.mockito.Mockito.times(2)).save(any(AIMessage.class));
    }

    @Test
    void sendMessage_emptyReply_asksOnceMoreAndSkipsOldEmptyMessages() {
        AIConversation conversation = newConversation(newLanguage("en", "English"), 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));
        when(messageRepository.findByConversation_IdOrderByCreatedAtAsc(1L))
                .thenReturn(
                        List.of(
                                new AIMessage(conversation, "USER", "hello", NOW),
                                new AIMessage(conversation, "ASSISTANT", "", NOW)));
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A1"));
        when(aiProvider.continueConversation(any())).thenReturn("", "Hi there!");

        assertThat(service.sendMessage(USER_ID, 1L, "en", null, null, "hi").reply())
                .isEqualTo("Hi there!");

        var request = org.mockito.ArgumentCaptor.forClass(ConversationRequest.class);
        verify(aiProvider, org.mockito.Mockito.times(2)).continueConversation(request.capture());
        assertThat(request.getValue().history())
                .extracting(ConversationTurn::content)
                .containsExactly("hello");
        assertThat(service.getConversation(USER_ID, 1L).messages()).hasSize(1);
    }

    @Test
    void streamMessage_emptyReplyTwice_failsAndSavesOnlyTheUserMessage() {
        AIConversation conversation = newConversation(newLanguage("en", "English"), 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A1"));

        assertThatThrownBy(() -> service.streamMessage(USER_ID, 1L, "Hi!", delta -> {}))
                .isInstanceOf(AIProviderException.class);

        verify(aiProvider, org.mockito.Mockito.times(2)).streamConversation(any(), any(), any());
        verify(messageRepository).save(any(AIMessage.class));
    }

    @Test
    void prepareStream_rejectsOverQuotaBeforeAnyReplyIsStreamed() {
        org.mockito.Mockito.doThrow(new TooManyRequestsException("Daily AI limit reached"))
                .when(usageService)
                .reserve(USER_ID);

        // Thrown while preparing, i.e. on the request thread, so the client gets a real 429
        // instead of an SSE response that was already committed as 200.
        assertThatThrownBy(() -> service.prepareStream(USER_ID, 1L, "Hi!"))
                .isInstanceOf(TooManyRequestsException.class);
        verify(aiProvider, never()).streamConversation(any(), any(), any());
        verify(messageRepository, never()).save(any(AIMessage.class));
    }

    @Test
    void prepareStream_rejectsAnotherUsersConversation() {
        when(conversationRepository.findByIdAndUser_Id(9L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.prepareStream(USER_ID, 9L, "Hi!"))
                .isInstanceOf(NotFoundException.class);
        verify(aiProvider, never()).streamConversation(any(), any(), any());
    }

    @Test
    void deleteConversation_removesOwnConversation() {
        AIConversation conversation = newConversation(newLanguage("ja", "Japanese"), 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));

        service.deleteConversation(USER_ID, 1L);

        verify(conversationRepository).delete(conversation);
    }

    @Test
    void deleteConversation_rejectsAnotherUsersConversation() {
        when(conversationRepository.findByIdAndUser_Id(9L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.deleteConversation(USER_ID, 9L))
                .isInstanceOf(NotFoundException.class);
        verify(conversationRepository, never()).delete(any(AIConversation.class));
    }

    @Test
    void endConversation_returnsMistakesAndSuggestsVocabulary() {
        Language english = newLanguage("en", "English");
        AIConversation conversation = newConversation(english, 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));
        when(messageRepository.findByConversation_IdOrderByCreatedAtAsc(1L)).thenReturn(List.of());
        ConversationSummary summary =
                new ConversationSummary(
                        "Great practice session!",
                        List.of(
                                new ConversationMistake(
                                        "Grammar",
                                        "Past tense",
                                        "I go yesterday.",
                                        "I went yesterday.",
                                        "past tense needed",
                                        null)),
                        List.of(new SuggestedVocabulary("achieve", "đạt được")),
                        List.of("could've said 'I'm doing well' instead of 'I good'"),
                        List.of("Past tense"));
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A1"));
        when(aiProvider.summarizeConversation(any())).thenReturn(summary);

        ConversationSummaryResponse response = service.endConversation(USER_ID, 1L);

        assertThat(response.overview()).isEqualTo("Great practice session!");
        assertThat(response.mistakes())
                .extracting(ConversationMistake::original)
                .containsExactly("I go yesterday.");
        assertThat(response.suggestedVocabulary()).hasSize(1);
        assertThat(response.suggestedVocabulary().get(0).word()).isEqualTo("achieve");
        assertThat(conversation.getEndedAt()).isNotNull();
        assertThat(conversation.getSummary())
                .contains("Great practice session!")
                .contains("Past tense");
    }

    @Test
    void endConversation_calledAgain_doesNotSummarizeAgain() {
        Language english = newLanguage("en", "English");
        AIConversation conversation = newConversation(english, 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));
        when(messageRepository.findByConversation_IdOrderByCreatedAtAsc(1L)).thenReturn(List.of());
        when(contextBuilder.build(USER_ID, "en")).thenReturn(LearnerContext.basic("en", "A1"));
        when(aiProvider.summarizeConversation(any()))
                .thenReturn(
                        new ConversationSummary(
                                "Nice work!", List.of(), List.of(), List.of(), List.of()));

        service.endConversation(USER_ID, 1L);
        ConversationSummaryResponse second = service.endConversation(USER_ID, 1L);

        assertThat(second.overview()).contains("Nice work!");
        assertThat(second.mistakes()).isEmpty();
        verify(aiProvider, org.mockito.Mockito.times(1)).summarizeConversation(any());
    }

    @Test
    void endConversation_savesMistakesKeepingOnlyGrammarKeysSentToTheAi() {
        AIConversation conversation = newConversation(newLanguage("ja", "Japanese"), 1L);
        when(conversationRepository.findByIdAndUser_Id(1L, USER_ID))
                .thenReturn(Optional.of(conversation));
        when(messageRepository.findByConversation_IdOrderByCreatedAtAsc(1L)).thenReturn(List.of());
        GrammarItemResponse wa =
                new GrammarItemResponse(
                        7L, "ja.grammar.wa", "N は", "là", null, "N5", List.of(), List.of());
        when(contextBuilder.build(USER_ID, "ja"))
                .thenReturn(
                        new LearnerContext("ja", "N5", null, List.of(), List.of(wa), List.of()));
        when(aiProvider.summarizeConversation(any()))
                .thenReturn(
                        new ConversationSummary(
                                "Good!",
                                List.of(
                                        new ConversationMistake(
                                                "Grammar",
                                                "は",
                                                "私が",
                                                "私は",
                                                "topic",
                                                "ja.grammar.wa"),
                                        new ConversationMistake(
                                                "Grammar",
                                                "?",
                                                "a",
                                                "b",
                                                "x",
                                                "ja.grammar.made-up")),
                                List.of(),
                                List.of(),
                                List.of()));

        service.endConversation(USER_ID, 1L);

        var request =
                org.mockito.ArgumentCaptor.forClass(
                        com.learnflow.backend.ai.provider.ConversationSummaryRequest.class);
        verify(aiProvider).summarizeConversation(request.capture());
        assertThat(request.getValue().grammarKeys()).containsExactly("ja.grammar.wa");
        verify(mistakeService)
                .recordAiMistakes(
                        eq(USER_ID),
                        eq("ja"),
                        eq(
                                List.of(
                                        new AiFound(7L, "私が", "私は", "topic"),
                                        new AiFound(null, "a", "b", "x"))),
                        eq(NOW));
    }

    @Test
    void sendMessage_unitScenarioWithoutUnitKey_isRejectedBeforeAnything() {
        assertThatThrownBy(() -> service.sendMessage(USER_ID, null, "ja", "UNIT", null, "hi"))
                .isInstanceOf(BadRequestException.class);
        verify(usageService, never()).reserve(any());
        verify(aiProvider, never()).continueConversation(any());
    }

    @Test
    void sendMessage_unitNotFinished_isRejectedBeforeTheQuotaIsCharged() {
        when(learningService.doneUnit(USER_ID, "ja.n5.u02"))
                .thenThrow(new BadRequestException("unitKey", "Unit not finished yet"));

        assertThatThrownBy(
                        () -> service.sendMessage(USER_ID, null, "ja", "UNIT", "ja.n5.u02", "hi"))
                .isInstanceOf(BadRequestException.class);
        verify(usageService, never()).reserve(any());
    }

    @Test
    void explainGrammar_anotherUsersMistake_isNotFoundAndNotCharged() {
        when(mistakeService.get(USER_ID, 5L)).thenThrow(new NotFoundException("Mistake not found"));

        assertThatThrownBy(() -> service.explainGrammar(USER_ID, "ja", "why?", null, 5L))
                .isInstanceOf(NotFoundException.class);
        verify(usageService, never()).reserve(any());
        verify(aiProvider, never()).explainGrammar(any());
    }

    @Test
    void scenarios_japaneseHasItsOwnList_withTheUnitConversation() {
        assertThat(service.scenarios("ja"))
                .extracting(com.learnflow.backend.ai.dto.response.ScenarioResponse::code)
                .contains("CONVENIENCE_STORE", "UNIT")
                .doesNotContain("SHOPPING", "WORK");
    }

    private static AIConversation newConversation(Language language, long id) {
        AIConversation conversation =
                new AIConversation(null, language, "CONVERSATION", null, null, NOW);
        try {
            var field = AIConversation.class.getDeclaredField("id");
            field.setAccessible(true);
            field.set(conversation, id);
        } catch (ReflectiveOperationException e) {
            throw new RuntimeException(e);
        }
        return conversation;
    }

    private static Language newLanguage(String code, String name) {
        Language language = new Language(code, name, true, code + "-XX");
        try {
            var field = Language.class.getDeclaredField("id");
            field.setAccessible(true);
            field.set(language, (short) 1);
        } catch (ReflectiveOperationException e) {
            throw new RuntimeException(e);
        }
        return language;
    }
}
