package com.learnflow.backend.srs;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.KanaGroup;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.domain.Rating;
import com.learnflow.backend.srs.domain.ReviewLog;
import com.learnflow.backend.srs.domain.SrsCard;
import com.learnflow.backend.srs.dto.request.ReviewRequest;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse;
import com.learnflow.backend.srs.dto.response.ReviewResultResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class SrsServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-01T17:30:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private static final KanaResponse A = kana(1L, "あ", "a");
    private static final KanaResponse I = kana(2L, "い", "i");
    private static final KanaResponse U = kana(3L, "う", "u");
    private static final KanaResponse E = kana(4L, "え", "e");
    private static final KanaResponse O = kana(5L, "お", "o");
    private static final KanaResponse JI = kana(6L, "じ", "ji");
    private static final KanaResponse DI = kana(7L, "ぢ", "ji");

    @Mock private SrsCardRepository cardRepository;
    @Mock private ReviewLogRepository logRepository;
    @Mock private CurriculumService curriculumService;
    @Mock private AccountService accountService;

    @BeforeEach
    void studiesJapanese() {
        lenient().when(accountService.studyLanguage(1L)).thenReturn("ja");
        lenient().when(curriculumService.languageOfKey(anyString())).thenReturn("ja");
    }

    private SrsService service() {
        return new SrsService(
                cardRepository, logRepository, curriculumService, accountService, CLOCK);
    }

    private static KanaResponse kana(Long id, String character, String romaji) {
        return new KanaResponse(
                id,
                "ja.kana.hira." + romaji + id,
                character,
                romaji,
                KanaScript.HIRAGANA,
                KanaGroup.BASIC,
                "a",
                id.intValue());
    }

    private static WordItemResponse word(Long id, String written, String reading, String meaning) {
        return new WordItemResponse(
                id,
                "ja.word." + id,
                "ja",
                written,
                reading,
                List.of(meaning),
                List.of(),
                "n5",
                null);
    }

    private static HanCharacterItemResponse kanji(
            Long id, String character, String meaning, List<String> on, List<String> kun) {
        return new HanCharacterItemResponse(
                id,
                "ja.kanji." + character,
                "ja",
                character,
                List.of(meaning),
                List.of(),
                on,
                kun,
                (short) 4,
                "n5");
    }

    private static SrsCard card(Long id, CardTarget target, Long targetId, CardState state) {
        SrsCard card = SrsCard.create(1L, "ja", target, targetId, state, 10, 2.5, NOW, NOW, true);
        ReflectionTestUtils.setField(card, "id", id);
        return card;
    }

    private static SrsCard card(Long id, Long kanaId, CardState state, double interval) {
        SrsCard card =
                SrsCard.create(
                        1L, "ja", CardTarget.KANA, kanaId, state, interval, 2.5, NOW, NOW, true);
        ReflectionTestUtils.setField(card, "id", id);
        return card;
    }

    @Test
    void createKanaCards_skipsExistingAndMakesNewCardsDueNow() {
        when(cardRepository.findByUserIdAndKanaIdIn(eq(1L), anyList()))
                .thenReturn(List.of(card(9L, 1L, CardState.REVIEW, 3)));

        int created = service().createCards(1L, "ja", CardTarget.KANA, List.of(1L, 2L, 2L), false);

        assertThat(created).isEqualTo(1);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<SrsCard>> saved = ArgumentCaptor.forClass(List.class);
        verify(cardRepository).saveAll(saved.capture());
        SrsCard card = saved.getValue().getFirst();
        assertThat(card.getKanaId()).isEqualTo(2L);
        assertThat(card.getState()).isEqualTo(CardState.NEW);
        assertThat(card.getDueAt()).isEqualTo(NOW);
    }

    @Test
    void createKanaCards_alreadyKnown_startInReviewAndComeBackInFourDays() {
        when(cardRepository.findByUserIdAndKanaIdIn(eq(1L), anyList())).thenReturn(List.of());

        service().createCards(1L, "ja", CardTarget.KANA, List.of(1L), true);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<SrsCard>> saved = ArgumentCaptor.forClass(List.class);
        verify(cardRepository).saveAll(saved.capture());
        SrsCard card = saved.getValue().getFirst();
        assertThat(card.getState()).isEqualTo(CardState.REVIEW);
        assertThat(card.getIntervalDays()).isEqualTo(SrsService.KNOWN_INTERVAL_DAYS);
        assertThat(card.getDueAt()).isEqualTo(NOW.plus(Duration.ofDays(4)));
    }

    @Test
    void review_wrongMultipleChoice_isAgainAndLogsTheAnswer() {
        SrsCard card = card(10L, 1L, CardState.REVIEW, 10);
        when(cardRepository.findByIdAndUserId(10L, 1L)).thenReturn(Optional.of(card));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        ReviewResultResponse result =
                service()
                        .review(
                                1L,
                                10L,
                                new ReviewRequest(QuestionType.AUDIO_TO_KANA, false, null, 1200));

        assertThat(result.rating()).isEqualTo(Rating.AGAIN);
        assertThat(result.state()).isEqualTo(CardState.RELEARNING);
        assertThat(result.dueAt()).isEqualTo(NOW.plus(Duration.ofMinutes(10)));
        ArgumentCaptor<ReviewLog> log = ArgumentCaptor.forClass(ReviewLog.class);
        verify(logRepository).save(log.capture());
        assertThat(log.getValue().getLocalDate()).isEqualTo(LocalDate.of(2026, 1, 2));
        assertThat(log.getValue().getPrevIntervalDays()).isEqualTo(10);
        assertThat(log.getValue().getResponseMs()).isEqualTo(1200);
    }

    @Test
    void review_selfGraded_usesTheUsersRating() {
        SrsCard card = card(10L, 1L, CardState.REVIEW, 10);
        when(cardRepository.findByIdAndUserId(10L, 1L)).thenReturn(Optional.of(card));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        ReviewResultResponse result =
                service()
                        .review(
                                1L,
                                10L,
                                new ReviewRequest(
                                        QuestionType.WRITE_KANA, null, Rating.EASY, null));

        assertThat(result.rating()).isEqualTo(Rating.EASY);
        assertThat(result.intervalDays()).isGreaterThan(10);
    }

    @Test
    void review_selfGradedWithoutRating_is400() {
        when(cardRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(card(10L, 1L, CardState.REVIEW, 10)));

        assertThatThrownBy(() ->
                        service()
                                .review(
                                        1L,
                                        10L,
                                        new ReviewRequest(
                                                QuestionType.WRITE_KANA, true, null, null)))
                .isInstanceOfSatisfying(
                        BadRequestException.class,
                        e -> assertThat(e.getErrors()).containsKey("rating"));
        verify(logRepository, never()).save(any());
    }

    @Test
    void review_multipleChoiceWithoutCorrect_is400() {
        when(cardRepository.findByIdAndUserId(10L, 1L))
                .thenReturn(Optional.of(card(10L, 1L, CardState.NEW, 0)));

        assertThatThrownBy(() ->
                        service()
                                .review(
                                        1L,
                                        10L,
                                        new ReviewRequest(
                                                QuestionType.KANA_TO_ROMAJI,
                                                null,
                                                Rating.GOOD,
                                                null)))
                .isInstanceOfSatisfying(
                        BadRequestException.class,
                        e -> assertThat(e.getErrors()).containsKey("correct"));
    }

    @Test
    void review_cardOfAnotherUser_is404() {
        when(cardRepository.findByIdAndUserId(10L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                        service()
                                .review(
                                        1L,
                                        10L,
                                        new ReviewRequest(
                                                QuestionType.KANA_TO_ROMAJI, true, null, null)))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void due_newCard_asksRomajiWithFourOptionsIncludingTheAnswer() {
        when(cardRepository.findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq("ja"), eq(NOW), any()))
                .thenReturn(List.of(card(10L, 1L, CardState.NEW, 0)));
        when(cardRepository.countByUserIdAndLanguageCodeAndDueAtLessThanEqual(1L, "ja", NOW))
                .thenReturn(7L);
        when(curriculumService.getKana(List.of(1L))).thenReturn(List.of(A));
        when(curriculumService.listKana(KanaScript.HIRAGANA))
                .thenReturn(List.of(A, I, U, E, O, JI, DI));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        DueCardsResponse due = service().due(1L, 20);

        assertThat(due.totalDue()).isEqualTo(7);
        assertThat(due.cards()).hasSize(1);
        assertThat(due.cards().getFirst().questionType()).isEqualTo(QuestionType.KANA_TO_ROMAJI);
        assertThat(due.cards().getFirst().options())
                .hasSize(4)
                .contains("a")
                .doesNotHaveDuplicates();
    }

    @Test
    void due_audioQuestion_neverOffersAKanaThatSoundsTheSame() {
        when(cardRepository.findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq("ja"), eq(NOW), any()))
                .thenReturn(List.of(card(10L, 6L, CardState.REVIEW, 2)));
        when(curriculumService.getKana(List.of(6L))).thenReturn(List.of(JI));
        when(curriculumService.listKana(KanaScript.HIRAGANA))
                .thenReturn(List.of(A, I, U, E, O, JI, DI));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        DueCardsResponse due = service().due(1L, 20);

        assertThat(due.cards().getFirst().questionType()).isEqualTo(QuestionType.AUDIO_TO_KANA);
        assertThat(due.cards().getFirst().options()).contains("じ").doesNotContain("ぢ");
    }

    @Test
    void newCardsToday_countsFromTheUsersLocalMidnight() {
        Instant midnight = Instant.parse("2026-01-01T17:00:00Z");
        when(accountService.startOfToday(1L)).thenReturn(midnight);
        when(cardRepository
                        .countByUserIdAndLanguageCodeAndCountsAsNewTrueAndCreatedAtGreaterThanEqual(
                                1L, "ja", midnight))
                .thenReturn(5L);

        assertThat(service().newCardsToday(1L)).isEqualTo(5);
    }

    @Test
    void due_newWord_asksItsMeaningWithoutOtherMeaningsOfTheSameWord() {
        WordItemResponse taberu = word(1L, "食べる", "たべる", "ăn");
        when(cardRepository.findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq("ja"), eq(NOW), any()))
                .thenReturn(List.of(card(10L, CardTarget.WORD, 1L, CardState.NEW)));
        when(curriculumService.getWords(List.of(1L))).thenReturn(List.of(taberu));
        when(curriculumService.wordPool("ja", "n5"))
                .thenReturn(
                        List.of(
                                taberu,
                                word(2L, null, "たべもの", "ăn"),
                                word(6L, null, "たべる", "từ đồng âm"),
                                word(7L, "食べる", "くう", "từ viết giống"),
                                word(3L, "飲む", "のむ", "uống"),
                                word(4L, "見る", "みる", "xem"),
                                word(5L, "行く", "いく", "đi")));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        ReviewCardResponse asked = service().due(1L, 20).cards().getFirst();

        assertThat(asked.questionType()).isEqualTo(QuestionType.WORD_TO_MEANING);
        assertThat(asked.word()).isEqualTo(taberu);
        assertThat(asked.answer()).isEqualTo("ăn");
        assertThat(asked.options())
                .containsExactlyInAnyOrder("ăn", "uống", "xem", "đi")
                .doesNotHaveDuplicates();
    }

    @Test
    void due_reviewKanji_asksAReadingAndNeverOffersAnotherReadingOfIt() {
        HanCharacterItemResponse gaku = kanji(1L, "学", "học", List.of("ガク"), List.of("まな(ぶ)"));
        when(cardRepository.findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq("ja"), eq(NOW), any()))
                .thenReturn(List.of(card(10L, CardTarget.HAN_CHARACTER, 1L, CardState.REVIEW)));
        when(curriculumService.getHanCharacters(List.of(1L))).thenReturn(List.of(gaku));
        when(curriculumService.hanCharacterPool("ja", "n5"))
                .thenReturn(
                        List.of(
                                gaku,
                                kanji(2L, "学", "học", List.of("まな(ぶ)"), List.of()),
                                kanji(3L, "山", "núi", List.of("サン"), List.of("やま")),
                                kanji(4L, "川", "sông", List.of("セン"), List.of("かわ")),
                                kanji(5L, "日", "ngày", List.of("ニチ"), List.of("ひ"))));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        ReviewCardResponse asked = service().due(1L, 20).cards().getFirst();

        assertThat(asked.questionType()).isEqualTo(QuestionType.KANJI_TO_READING);
        assertThat(asked.answer()).isEqualTo("ガク");
        assertThat(asked.options()).contains("ガク").doesNotContain("まな(ぶ)").hasSize(4);
    }

    @Test
    void due_matureWord_typedQuestionHasNoOptions() {
        WordItemResponse kore = word(1L, null, "これ", "cái này");
        when(cardRepository.findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq("ja"), eq(NOW), any()))
                .thenReturn(List.of(card(10L, CardTarget.WORD, 1L, CardState.REVIEW)));
        when(curriculumService.getWords(List.of(1L))).thenReturn(List.of(kore));
        when(curriculumService.wordPool("ja", "n5")).thenReturn(List.of(kore));
        when(accountService.today(1L)).thenReturn(LocalDate.of(2026, 1, 2));

        ReviewCardResponse asked = service().due(1L, 20).cards().getFirst();

        assertThat(asked.questionType()).isEqualTo(QuestionType.MEANING_TO_KANA);
        assertThat(asked.answer()).isEqualTo("これ");
        assertThat(asked.options()).isEmpty();
    }

    @Test
    void addWord_unknownWord_is404() {
        when(curriculumService.getWords(List.of(99L))).thenReturn(List.of());

        assertThatThrownBy(() -> service().addWord(1L, 99L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void addWord_createsACardOnlyOnce() {
        when(curriculumService.getWords(List.of(1L)))
                .thenReturn(List.of(word(1L, null, "これ", "cái này")));
        when(cardRepository.findByUserIdAndWordIdIn(eq(1L), anyList()))
                .thenReturn(List.of())
                .thenReturn(List.of(card(10L, CardTarget.WORD, 1L, CardState.NEW)));

        assertThat(service().addWord(1L, 1L)).isTrue();
        assertThat(service().addWord(1L, 1L)).isFalse();
    }

    @Test
    void overlappingMeanings_areNeverOfferedAsDistractors() {
        assertThat(SrsService.overlapsAny("sách", List.of("sách, gốc"))).isTrue();
        assertThat(SrsService.overlapsAny("Sách vở", List.of("sách"))).isTrue();
        assertThat(SrsService.overlapsAny("núi", List.of("sách, gốc"))).isFalse();
    }
}
