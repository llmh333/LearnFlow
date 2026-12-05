package com.learnflow.backend.srs;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.KanaGroup;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.domain.Rating;
import com.learnflow.backend.srs.domain.ReviewLog;
import com.learnflow.backend.srs.domain.SrsCard;
import com.learnflow.backend.srs.dto.request.ReviewRequest;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.ReviewResultResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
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

    private static SrsCard card(Long id, Long kanaId, CardState state, double interval) {
        SrsCard card = SrsCard.forKana(1L, kanaId, state, interval, 2.5, NOW, NOW);
        ReflectionTestUtils.setField(card, "id", id);
        return card;
    }

    @Test
    void createKanaCards_skipsExistingAndMakesNewCardsDueNow() {
        when(cardRepository.findByUserIdAndKanaIdIn(eq(1L), anyList()))
                .thenReturn(List.of(card(9L, 1L, CardState.REVIEW, 3)));

        int created = service().createKanaCards(1L, List.of(1L, 2L, 2L), false);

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

        service().createKanaCards(1L, List.of(1L), true);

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
        when(cardRepository.findByUserIdAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq(NOW), any()))
                .thenReturn(List.of(card(10L, 1L, CardState.NEW, 0)));
        when(cardRepository.countByUserIdAndDueAtLessThanEqual(1L, NOW)).thenReturn(7L);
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
        when(cardRepository.findByUserIdAndDueAtLessThanEqualOrderByDueAtAsc(
                        eq(1L), eq(NOW), any()))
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
        when(cardRepository.countByUserIdAndCreatedAtGreaterThanEqual(1L, midnight)).thenReturn(5L);

        assertThat(service().newCardsToday(1L)).isEqualTo(5);
    }
}
