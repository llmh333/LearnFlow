package com.learnflow.backend.srs;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.domain.Rating;
import com.learnflow.backend.srs.domain.ReviewLog;
import com.learnflow.backend.srs.domain.SrsCard;
import com.learnflow.backend.srs.dto.request.ReviewRequest;
import com.learnflow.backend.srs.dto.response.CardStatusResponse;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse;
import com.learnflow.backend.srs.dto.response.ReviewResultResponse;
import com.learnflow.backend.srs.engine.ChoiceBuilder;
import com.learnflow.backend.srs.engine.QuestionPicker;
import com.learnflow.backend.srs.engine.RatingPolicy;
import com.learnflow.backend.srs.engine.Schedule;
import com.learnflow.backend.srs.engine.Sm2Algorithm;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Review cards: creating them, picking what is due, and scheduling answers with SM-2. */
@Service
@Transactional
public class SrsService {

    /** Tested-out items start here: known, but checked again soon. */
    static final double KNOWN_INTERVAL_DAYS = 4;

    /** Largest page of due cards one request returns. */
    static final int MAX_DUE_LIMIT = 100;

    private final SrsCardRepository cardRepository;
    private final ReviewLogRepository logRepository;
    private final CurriculumService curriculumService;
    private final AccountService accountService;
    private final Clock clock;

    public SrsService(
            SrsCardRepository cardRepository,
            ReviewLogRepository logRepository,
            CurriculumService curriculumService,
            AccountService accountService,
            Clock clock) {
        this.cardRepository = cardRepository;
        this.logRepository = logRepository;
        this.curriculumService = curriculumService;
        this.accountService = accountService;
        this.clock = clock;
    }

    /**
     * Creates the missing kana cards. New cards are due at once; {@code alreadyKnown} cards (tested
     * out) start in review and come back in {@value #KNOWN_INTERVAL_DAYS} days.
     *
     * @return how many cards were created
     */
    // shortcut: two concurrent calls for the same kana can both pass the existence check, and the
    // second then fails on uq_srs_card_user_kana; acceptable while a user has one active device.
    public int createKanaCards(Long userId, Collection<Long> kanaIds, boolean alreadyKnown) {
        Set<Long> existing =
                cardRepository.findByUserIdAndKanaIdIn(userId, kanaIds).stream()
                        .map(SrsCard::getKanaId)
                        .collect(Collectors.toSet());
        Instant now = Instant.now(clock);
        List<SrsCard> cards =
                new HashSet<>(kanaIds)
                        .stream()
                                .filter(id -> !existing.contains(id))
                                .map(id ->
                                        alreadyKnown
                                                ? SrsCard.forKana(
                                                        userId,
                                                        id,
                                                        CardState.REVIEW,
                                                        KNOWN_INTERVAL_DAYS,
                                                        Schedule.INITIAL_EASE_FACTOR,
                                                        plusDays(now, KNOWN_INTERVAL_DAYS),
                                                        now)
                                                : SrsCard.forKana(
                                                        userId,
                                                        id,
                                                        CardState.NEW,
                                                        0,
                                                        Schedule.INITIAL_EASE_FACTOR,
                                                        now,
                                                        now))
                                .toList();
        cardRepository.saveAll(cards);
        return cards.size();
    }

    /** Cards created since the start of the user's local day (D7). */
    @Transactional(readOnly = true)
    public long newCardsToday(Long userId) {
        return cardRepository.countByUserIdAndCreatedAtGreaterThanEqual(
                userId, accountService.startOfToday(userId));
    }

    @Transactional(readOnly = true)
    public List<CardStatusResponse> kanaCardStatuses(Long userId, Collection<Long> kanaIds) {
        return cardRepository.findByUserIdAndKanaIdIn(userId, kanaIds).stream()
                .map(c ->
                        new CardStatusResponse(
                                c.getKanaId(), c.getState(), c.getIntervalDays(), c.getDueAt()))
                .toList();
    }

    /** Up to {@code limit} due cards (clamped to 1–{@value #MAX_DUE_LIMIT}). */
    @Transactional(readOnly = true)
    public DueCardsResponse due(Long userId, int limit) {
        int pageSize = Math.clamp(limit, 1, MAX_DUE_LIMIT);
        Instant now = Instant.now(clock);
        // R2 only creates kana cards; word/kanji/grammar questions join in R3.
        List<SrsCard> cards =
                cardRepository
                        .findByUserIdAndDueAtLessThanEqualOrderByDueAtAsc(
                                userId, now, PageRequest.of(0, pageSize))
                        .stream()
                        .filter(c -> c.getKanaId() != null)
                        .toList();
        Map<Long, KanaResponse> kana =
                curriculumService.getKana(cards.stream().map(SrsCard::getKanaId).toList()).stream()
                        .collect(Collectors.toMap(KanaResponse::id, Function.identity()));
        Map<KanaScript, List<KanaResponse>> pools = new EnumMap<>(KanaScript.class);
        long epochDay = accountService.today(userId).toEpochDay();
        List<ReviewCardResponse> asked =
                cards.stream()
                        .map(c -> {
                            KanaResponse k = kana.get(c.getKanaId());
                            List<KanaResponse> pool =
                                    pools.computeIfAbsent(k.script(), curriculumService::listKana);
                            return ask(c, k, pool, new Random(c.getId() * 31 + epochDay));
                        })
                        .toList();
        return new DueCardsResponse(
                cardRepository.countByUserIdAndDueAtLessThanEqual(userId, now), asked);
    }

    public ReviewResultResponse review(Long userId, Long cardId, ReviewRequest request) {
        SrsCard card =
                cardRepository
                        .findByIdAndUserId(cardId, userId)
                        .orElseThrow(() -> new NotFoundException("Card not found: " + cardId));
        Rating rating = ratingOf(request);
        double previousInterval = card.getIntervalDays();
        Schedule next =
                Sm2Algorithm.next(
                        new Schedule(card.getState(), previousInterval, card.getEaseFactor()),
                        rating);
        Instant now = Instant.now(clock);
        card.reschedule(
                next.state(),
                next.intervalDays(),
                next.easeFactor(),
                plusDays(now, next.intervalDays()));
        LocalDate today = accountService.today(userId);
        logRepository.save(
                new ReviewLog(
                        card,
                        now,
                        today,
                        request.questionType(),
                        rating,
                        previousInterval,
                        request.responseMs()));
        return new ReviewResultResponse(
                card.getId(), rating, card.getState(), card.getIntervalDays(), card.getDueAt());
    }

    private static Rating ratingOf(ReviewRequest request) {
        if (request.questionType().isSelfGraded()) {
            if (request.rating() == null) {
                throw new BadRequestException("rating", "is required for self-graded questions");
            }
            return request.rating();
        }
        if (request.correct() == null) {
            throw new BadRequestException("correct", "is required for multiple-choice questions");
        }
        return RatingPolicy.fromAnswer(request.correct(), request.responseMs());
    }

    private static ReviewCardResponse ask(
            SrsCard card, KanaResponse kana, List<KanaResponse> pool, Random random) {
        QuestionType type =
                QuestionPicker.forKana(
                        new Schedule(
                                card.getState(), card.getIntervalDays(), card.getEaseFactor()));
        List<String> options =
                switch (type) {
                    case KANA_TO_ROMAJI ->
                            ChoiceBuilder.options(
                                    kana.romaji(),
                                    pool.stream().map(KanaResponse::romaji).toList(),
                                    random);
                    // Kana that sound the same (じ/ぢ) cannot be told apart by ear: leave them out.
                    case AUDIO_TO_KANA ->
                            ChoiceBuilder.options(
                                    kana.character(),
                                    pool.stream()
                                            .filter(k ->
                                                    k.id().equals(kana.id())
                                                            || !k.romaji().equals(kana.romaji()))
                                            .map(KanaResponse::character)
                                            .toList(),
                                    random);
                    case WRITE_KANA -> List.of();
                };
        return new ReviewCardResponse(card.getId(), card.getState(), type, kana, options);
    }

    private static Instant plusDays(Instant from, double days) {
        return from.plus(Duration.ofSeconds(Math.round(days * 24 * 60 * 60)));
    }
}
