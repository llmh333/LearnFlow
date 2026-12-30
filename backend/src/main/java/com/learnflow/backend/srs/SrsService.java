package com.learnflow.backend.srs;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.srs.domain.CardState;
import com.learnflow.backend.srs.domain.CardTarget;
import com.learnflow.backend.srs.domain.QuestionType;
import com.learnflow.backend.srs.domain.Rating;
import com.learnflow.backend.srs.domain.ReviewLog;
import com.learnflow.backend.srs.domain.SrsCard;
import com.learnflow.backend.srs.dto.request.ReviewRequest;
import com.learnflow.backend.srs.dto.response.AnswerCountResponse;
import com.learnflow.backend.srs.dto.response.CardStatusResponse;
import com.learnflow.backend.srs.dto.response.CardSummaryResponse;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.GrammarQuestionResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse;
import com.learnflow.backend.srs.dto.response.ReviewCardResponse.ClozeResponse;
import com.learnflow.backend.srs.dto.response.ReviewResultResponse;
import com.learnflow.backend.srs.engine.ChoiceBuilder;
import com.learnflow.backend.srs.engine.GrammarCloze;
import com.learnflow.backend.srs.engine.QuestionPicker;
import com.learnflow.backend.srs.engine.RatingPolicy;
import com.learnflow.backend.srs.engine.Schedule;
import com.learnflow.backend.srs.engine.Sm2Algorithm;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Review cards: creating them, picking what is due, and scheduling answers with SM-2. */
@Service
@Transactional
public class SrsService {

    /** Words that put an English sentence in the past. */
    private static final Pattern PAST_TIME = Pattern.compile("\\b(yesterday|last|ago)\\b");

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
     * Creates the missing cards for one kind of content. New cards are due at once; {@code
     * alreadyKnown} cards (tested out) start in review and come back in {@value
     * #KNOWN_INTERVAL_DAYS} days.
     *
     * @return how many cards were created
     */
    // shortcut: two concurrent calls for the same item can both pass the existence check, and the
    // second then fails on the partial unique index; acceptable while a user has one device.
    public int createCards(
            Long userId,
            String language,
            CardTarget target,
            Collection<Long> ids,
            boolean alreadyKnown) {
        return createCards(userId, language, target, ids, alreadyKnown, !alreadyKnown);
    }

    private int createCards(
            Long userId,
            String language,
            CardTarget target,
            Collection<Long> ids,
            boolean alreadyKnown,
            boolean countsAsNew) {
        if (ids.isEmpty()) {
            return 0;
        }
        Set<Long> existing =
                existingCards(userId, target, ids).stream()
                        .map(SrsCard::targetId)
                        .collect(Collectors.toSet());
        Instant now = Instant.now(clock);
        List<SrsCard> cards =
                new LinkedHashSet<>(ids)
                        .stream()
                                .filter(id -> !existing.contains(id))
                                .map(id ->
                                        newCard(
                                                userId,
                                                language,
                                                target,
                                                id,
                                                alreadyKnown,
                                                countsAsNew,
                                                now))
                                .toList();
        cardRepository.saveAll(cards);
        return cards.size();
    }

    /**
     * Adds one dictionary word to the user's reviews (outside any lesson, so not counted against
     * the daily new-item limit).
     *
     * @return true when a card was created, false when the word already had one
     */
    public boolean addWord(Long userId, Long wordId) {
        WordItemResponse word =
                curriculumService.getWords(List.of(wordId)).stream()
                        .findFirst()
                        .orElseThrow(() -> new NotFoundException("Word not found: " + wordId));
        return createCards(userId, word.language(), CardTarget.WORD, List.of(wordId), false, false)
                == 1;
    }

    /** New items of the studied language since the start of the user's local day (D7, D70). */
    @Transactional(readOnly = true)
    public long newCardsToday(Long userId) {
        return cardRepository
                .countByUserIdAndLanguageCodeAndCountsAsNewTrueAndCreatedAtGreaterThanEqual(
                        userId,
                        accountService.studyLanguage(userId),
                        accountService.startOfToday(userId));
    }

    @Transactional(readOnly = true)
    public List<CardStatusResponse> cardStatuses(
            Long userId, CardTarget target, Collection<Long> ids) {
        return existingCards(userId, target, ids).stream()
                .map(c ->
                        new CardStatusResponse(
                                c.targetId(), c.getState(), c.getIntervalDays(), c.getDueAt()))
                .toList();
    }

    /** How many cards of the studied language are due now (D70). */
    @Transactional(readOnly = true)
    public long dueCount(Long userId) {
        return cardRepository.countByUserIdAndLanguageCodeAndDueAtLessThanEqual(
                userId, accountService.studyLanguage(userId), Instant.now(clock));
    }

    /** Reviews answered on one local day. */
    @Transactional(readOnly = true)
    public long reviewsOn(Long userId, LocalDate day) {
        return logRepository.countByUserIdAndLocalDate(userId, day);
    }

    /** Milliseconds spent answering per local day since {@code from}; only days with reviews. */
    @Transactional(readOnly = true)
    public Map<LocalDate, Long> reviewMillisByDaySince(Long userId, LocalDate from) {
        Map<LocalDate, Long> byDay = new HashMap<>();
        for (Object[] row : logRepository.sumResponseMsByDaySince(userId, from)) {
            byDay.put((LocalDate) row[0], ((Number) row[1]).longValue());
        }
        return byDay;
    }

    /** Answers per question type since {@code from}: the review side of skill scores (D49). */
    @Transactional(readOnly = true)
    public List<AnswerCountResponse> answerCountsSince(Long userId, LocalDate from) {
        return logRepository.countAnswersByQuestionTypeSince(userId, from).stream()
                .map(row ->
                        new AnswerCountResponse(
                                (QuestionType) row[0],
                                ((Number) row[1]).longValue(),
                                ((Number) row[2]).longValue()))
                .toList();
    }

    /** Words of the user's {@code limit} newest word cards, newest first (D65). */
    @Transactional(readOnly = true)
    public List<WordItemResponse> recentWords(Long userId, int limit) {
        List<Long> ids =
                cardRepository
                        .findByUserIdAndLanguageCodeAndWordIdIsNotNullOrderByCreatedAtDescIdDesc(
                                userId,
                                accountService.studyLanguage(userId),
                                PageRequest.of(0, limit))
                        .stream()
                        .map(SrsCard::getWordId)
                        .toList();
        return inOrder(ids, curriculumService.getWords(ids), WordItemResponse::id);
    }

    /** Grammar points of the user's {@code limit} newest grammar cards, newest first (D65). */
    @Transactional(readOnly = true)
    public List<GrammarItemResponse> learnedGrammar(Long userId, int limit) {
        List<Long> ids =
                cardRepository
                        .findByUserIdAndLanguageCodeAndGrammarPointIdIsNotNullOrderByCreatedAtDescIdDesc(
                                userId,
                                accountService.studyLanguage(userId),
                                PageRequest.of(0, limit))
                        .stream()
                        .map(SrsCard::getGrammarPointId)
                        .toList();
        return inOrder(ids, curriculumService.getGrammarPoints(ids), GrammarItemResponse::id);
    }

    private static <T> List<T> inOrder(List<Long> ids, List<T> items, Function<T, Long> idOf) {
        Map<Long, T> byId = items.stream().collect(Collectors.toMap(idOf, Function.identity()));
        return ids.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    /** Every card of the studied language, without content: what progress counts use (D70). */
    @Transactional(readOnly = true)
    public List<CardSummaryResponse> cardSummaries(Long userId) {
        return cardRepository
                .findByUserIdAndLanguageCode(userId, accountService.studyLanguage(userId))
                .stream()
                .map(c -> new CardSummaryResponse(c.target(), c.getState(), c.getIntervalDays()))
                .toList();
    }

    /** Up to {@code limit} due cards (clamped to 1–{@value #MAX_DUE_LIMIT}), oldest due first. */
    @Transactional(readOnly = true)
    public DueCardsResponse due(Long userId, int limit) {
        Instant now = Instant.now(clock);
        String language = accountService.studyLanguage(userId);
        List<SrsCard> cards =
                cardRepository.findByUserIdAndLanguageCodeAndDueAtLessThanEqualOrderByDueAtAsc(
                        userId,
                        language,
                        now,
                        PageRequest.of(0, Math.clamp(limit, 1, MAX_DUE_LIMIT)));
        Questions questions =
                new Questions(
                        byId(
                                idsOf(cards, CardTarget.KANA),
                                curriculumService::getKana,
                                KanaResponse::id),
                        byId(
                                idsOf(cards, CardTarget.WORD),
                                curriculumService::getWords,
                                WordItemResponse::id),
                        byId(
                                idsOf(cards, CardTarget.HAN_CHARACTER),
                                curriculumService::getHanCharacters,
                                HanCharacterItemResponse::id),
                        byId(
                                idsOf(cards, CardTarget.GRAMMAR_POINT),
                                curriculumService::getGrammarPoints,
                                GrammarItemResponse::id),
                        accountService.today(userId).toEpochDay());
        return new DueCardsResponse(
                cardRepository.countByUserIdAndLanguageCodeAndDueAtLessThanEqual(
                        userId, language, now),
                cards.stream().map(questions::ask).filter(Objects::nonNull).toList());
    }

    public ReviewResultResponse review(Long userId, Long cardId, ReviewRequest request) {
        SrsCard card =
                cardRepository
                        .findByIdAndUserId(cardId, userId)
                        .orElseThrow(() -> new NotFoundException("Card not found: " + cardId));
        Rating rating = ratingOf(request);
        double previousInterval = card.getIntervalDays();
        Schedule next = Sm2Algorithm.next(scheduleOf(card), rating);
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

    /**
     * A cloze of every example of these grammar points, for a unit's placement test (D113); an
     * example with nothing to hide is left out.
     */
    @Transactional(readOnly = true)
    public List<GrammarQuestionResponse> grammarQuestions(List<GrammarItemResponse> points) {
        List<GrammarQuestionResponse> questions = new ArrayList<>();
        for (GrammarItemResponse g : points) {
            for (SentenceItemResponse s : g.examples()) {
                GrammarCloze.Cloze c = clozeOf(g, s, s.id(), new Random(s.id()));
                if (c != null) {
                    questions.add(
                            new GrammarQuestionResponse(
                                    g.key(),
                                    s,
                                    new ClozeResponse(c.before(), c.after()),
                                    c.answer(),
                                    c.options()));
                }
            }
        }
        return questions;
    }

    /** Hides one part of an example; null when the pattern has no part to hide in it. */
    private GrammarCloze.Cloze clozeOf(
            GrammarItemResponse g, SentenceItemResponse sentence, long variant, Random random) {
        GrammarCloze.Cloze written = GrammarCloze.written(g.clozes(), sentence.text(), random);
        if (written != null) {
            return written;
        }
        String language = curriculumService.languageOfKey(g.key());
        GrammarCloze.Cloze cloze =
                GrammarCloze.of(
                        g.pattern(),
                        sentence.text(),
                        curriculumService.grammarClozeClasses(language),
                        curriculumService.grammarClozeExclusions(language),
                        curriculumService.separatesWords(language),
                        variant,
                        random);
        return cloze != null ? cloze : verbClozeOf(language, g.pattern(), sentence.text(), random);
    }

    /**
     * The verb form a pattern is about (D114): V-ing anywhere, a past form only where the sentence
     * says when it was, since Vietnamese does not mark the tense. Null when there is none.
     */
    private GrammarCloze.Cloze verbClozeOf(
            String language, String pattern, String text, Random random) {
        boolean ing = pattern.contains("V-ing");
        boolean past = pattern.contains("V-ed") && PAST_TIME.matcher(text).find();
        if (!ing && !past) {
            return null;
        }
        for (String word : text.toLowerCase(Locale.ROOT).split("[^a-z]+")) {
            List<String> forms = curriculumService.verbForms(language, word);
            boolean isIng = !forms.isEmpty() && word.equals(forms.getLast());
            if (isIng ? ing : past && !forms.isEmpty() && !forms.contains(word)) {
                return GrammarCloze.ofVerb(text, word, forms, random);
            }
        }
        return null;
    }

    /** Builds each due card's question; distractor pools are loaded once per script or level. */
    private final class Questions {
        private final Map<Long, KanaResponse> kana;
        private final Map<Long, WordItemResponse> words;
        private final Map<Long, HanCharacterItemResponse> characters;
        private final Map<Long, GrammarItemResponse> grammar;
        private final long epochDay;
        private final Map<KanaScript, List<KanaResponse>> kanaPools = new HashMap<>();
        private final Map<String, List<WordItemResponse>> wordPools = new HashMap<>();
        private final Map<String, List<HanCharacterItemResponse>> characterPools = new HashMap<>();

        Questions(
                Map<Long, KanaResponse> kana,
                Map<Long, WordItemResponse> words,
                Map<Long, HanCharacterItemResponse> characters,
                Map<Long, GrammarItemResponse> grammar,
                long epochDay) {
            this.kana = kana;
            this.words = words;
            this.characters = characters;
            this.grammar = grammar;
            this.epochDay = epochDay;
        }

        /** The card's question; null for a grammar point without an example to ask about. */
        ReviewCardResponse ask(SrsCard card) {
            Random random = new Random(card.getId() * 31 + epochDay);
            return switch (card.target()) {
                case KANA -> askKana(card, kana.get(card.getKanaId()), random);
                case WORD -> askWord(card, words.get(card.getWordId()), random);
                case HAN_CHARACTER ->
                        askCharacter(card, characters.get(card.getHanCharacterId()), random);
                case GRAMMAR_POINT ->
                        askGrammar(card, grammar.get(card.getGrammarPointId()), random);
            };
        }

        /** A cloze or a rebuild of one example, which changes from day to day (D63). */
        private ReviewCardResponse askGrammar(SrsCard card, GrammarItemResponse g, Random random) {
            if (g == null || g.examples().isEmpty()) {
                return null;
            }
            long variant = card.getId() + epochDay;
            SentenceItemResponse sentence =
                    g.examples().get((int) Math.floorMod(variant, g.examples().size()));
            GrammarCloze.Cloze cloze = clozeOf(g, sentence, variant / 2, random);
            QuestionType type = QuestionPicker.forGrammar(scheduleOf(card), cloze != null, variant);
            if (type == QuestionType.GRAMMAR_CLOZE) {
                return new ReviewCardResponse(
                        card.getId(),
                        card.getState(),
                        type,
                        null,
                        null,
                        null,
                        g,
                        sentence,
                        new ClozeResponse(cloze.before(), cloze.after()),
                        cloze.answer(),
                        cloze.options());
            }
            return new ReviewCardResponse(
                    card.getId(),
                    card.getState(),
                    type,
                    null,
                    null,
                    null,
                    g,
                    sentence,
                    null,
                    sentence.text(),
                    List.of());
        }

        private ReviewCardResponse askKana(SrsCard card, KanaResponse k, Random random) {
            QuestionType type = QuestionPicker.forKana(scheduleOf(card));
            List<KanaResponse> pool =
                    kanaPools.computeIfAbsent(k.script(), curriculumService::listKana);
            return switch (type) {
                case KANA_TO_ROMAJI ->
                        card(
                                card,
                                type,
                                k,
                                null,
                                null,
                                k.romaji(),
                                ChoiceBuilder.options(
                                        k.romaji(),
                                        pool.stream().map(KanaResponse::romaji).toList(),
                                        random));
                // Kana that sound the same (じ/ぢ) cannot be told apart by ear: leave them out.
                case AUDIO_TO_KANA ->
                        card(
                                card,
                                type,
                                k,
                                null,
                                null,
                                k.character(),
                                ChoiceBuilder.options(
                                        k.character(),
                                        pool.stream()
                                                .filter(p -> !p.romaji().equals(k.romaji()))
                                                .map(KanaResponse::character)
                                                .toList(),
                                        random));
                default -> card(card, type, k, null, null, k.character(), List.of());
            };
        }

        private ReviewCardResponse askWord(SrsCard card, WordItemResponse w, Random random) {
            QuestionType type =
                    QuestionPicker.forWord(
                            scheduleOf(card),
                            w.written() != null,
                            curriculumService.asksSpelling(w.language()),
                            card.getId() + epochDay);
            List<WordItemResponse> pool =
                    wordPools.computeIfAbsent(
                            w.language() + "/" + w.level(),
                            key -> curriculumService.wordPool(w.language(), w.level()));
            String meaning = w.meaningsVi().getFirst();
            return switch (type) {
                case WORD_TO_MEANING, AUDIO_TO_MEANING ->
                        card(
                                card,
                                type,
                                null,
                                w,
                                null,
                                meaning,
                                ChoiceBuilder.options(
                                        meaning,
                                        pool.stream()
                                                // Homophones (他／她) would both be right when heard.
                                                .filter(p -> !p.reading().equals(w.reading()))
                                                .filter(p -> !sameSpelling(p, w))
                                                .map(p -> p.meaningsVi().getFirst())
                                                .filter(m -> !overlapsAny(m, w.meaningsVi()))
                                                .toList(),
                                        random));
                case WORD_TO_READING ->
                        card(
                                card,
                                type,
                                null,
                                w,
                                null,
                                w.reading(),
                                ChoiceBuilder.options(
                                        w.reading(),
                                        pool.stream()
                                                .filter(p -> !sameSpelling(p, w))
                                                .map(WordItemResponse::reading)
                                                .toList(),
                                        random));
                case MEANING_TO_SPELLING, AUDIO_TO_SPELLING ->
                        card(card, type, null, w, null, w.written(), List.of());
                default -> card(card, type, null, w, null, w.reading(), List.of());
            };
        }

        private ReviewCardResponse askCharacter(
                SrsCard card, HanCharacterItemResponse h, Random random) {
            QuestionType type = QuestionPicker.forHanCharacter(scheduleOf(card));
            List<HanCharacterItemResponse> pool =
                    characterPools.computeIfAbsent(
                            h.language() + "/" + h.level(),
                            key -> curriculumService.hanCharacterPool(h.language(), h.level()));
            // A character without readings can only be asked for its meaning.
            if (type == QuestionType.KANJI_TO_READING && !h.allReadings().isEmpty()) {
                String reading = h.allReadings().getFirst();
                return card(
                        card,
                        type,
                        null,
                        null,
                        h,
                        reading,
                        ChoiceBuilder.options(
                                reading,
                                pool.stream()
                                        .flatMap(p -> p.allReadings().stream().limit(1))
                                        .filter(r -> !h.allReadings().contains(r))
                                        .toList(),
                                random));
            }
            String meaning = h.meaningsVi().getFirst();
            return card(
                    card,
                    QuestionType.KANJI_TO_MEANING,
                    null,
                    null,
                    h,
                    meaning,
                    ChoiceBuilder.options(
                            meaning,
                            pool.stream()
                                    .map(p -> p.meaningsVi().getFirst())
                                    .filter(m -> !overlapsAny(m, h.meaningsVi()))
                                    .toList(),
                            random));
        }

        private static ReviewCardResponse card(
                SrsCard card,
                QuestionType type,
                KanaResponse kana,
                WordItemResponse word,
                HanCharacterItemResponse character,
                String answer,
                List<String> options) {
            return new ReviewCardResponse(
                    card.getId(),
                    card.getState(),
                    type,
                    kana,
                    word,
                    character,
                    null,
                    null,
                    null,
                    answer,
                    options);
        }
    }

    private List<SrsCard> existingCards(Long userId, CardTarget target, Collection<Long> ids) {
        return switch (target) {
            case KANA -> cardRepository.findByUserIdAndKanaIdIn(userId, ids);
            case WORD -> cardRepository.findByUserIdAndWordIdIn(userId, ids);
            case HAN_CHARACTER -> cardRepository.findByUserIdAndHanCharacterIdIn(userId, ids);
            case GRAMMAR_POINT -> cardRepository.findByUserIdAndGrammarPointIdIn(userId, ids);
        };
    }

    private SrsCard newCard(
            Long userId,
            String language,
            CardTarget target,
            Long id,
            boolean alreadyKnown,
            boolean countsAsNew,
            Instant now) {
        return alreadyKnown
                ? SrsCard.create(
                        userId,
                        language,
                        target,
                        id,
                        CardState.REVIEW,
                        KNOWN_INTERVAL_DAYS,
                        Schedule.INITIAL_EASE_FACTOR,
                        plusDays(now, KNOWN_INTERVAL_DAYS),
                        now,
                        countsAsNew)
                : SrsCard.create(
                        userId,
                        language,
                        target,
                        id,
                        CardState.NEW,
                        0,
                        Schedule.INITIAL_EASE_FACTOR,
                        now,
                        now,
                        countsAsNew);
    }

    private static List<Long> idsOf(List<SrsCard> cards, CardTarget target) {
        return cards.stream().filter(c -> c.target() == target).map(SrsCard::targetId).toList();
    }

    private static <T> Map<Long, T> byId(
            List<Long> ids, Function<List<Long>, List<T>> load, Function<T, Long> id) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return load.apply(ids).stream().collect(Collectors.toMap(id, Function.identity()));
    }

    /**
     * Whether a candidate distractor overlaps any meaning of the answer item, e.g. "sách" and
     * "sách, gốc": such a pair reads as two right answers, so it is never offered.
     */
    static boolean overlapsAny(String candidate, List<String> meanings) {
        String c = candidate.toLowerCase(Locale.ROOT);
        return meanings.stream()
                .map(m -> m.toLowerCase(Locale.ROOT))
                .anyMatch(m -> m.contains(c) || c.contains(m));
    }

    /** 一日 is both いちにち and ついたち: shown in writing, either reading or meaning is right. */
    private static boolean sameSpelling(WordItemResponse a, WordItemResponse b) {
        return a.written() != null && a.written().equals(b.written());
    }

    private static Schedule scheduleOf(SrsCard card) {
        return new Schedule(card.getState(), card.getIntervalDays(), card.getEaseFactor());
    }

    private static Rating ratingOf(ReviewRequest request) {
        if (request.questionType().isSelfGraded()) {
            if (request.rating() == null) {
                throw new BadRequestException("rating", "is required for self-graded questions");
            }
            return request.rating();
        }
        if (request.correct() == null) {
            throw new BadRequestException("correct", "is required for this question type");
        }
        return RatingPolicy.fromAnswer(request.correct(), request.responseMs());
    }

    private static Instant plusDays(Instant from, double days) {
        return from.plus(Duration.ofSeconds(Math.round(days * 24 * 60 * 60)));
    }
}
