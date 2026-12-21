package com.learnflow.backend.mistake;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.common.web.PageResponse;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.mistake.domain.Mistake;
import com.learnflow.backend.mistake.dto.response.DueMistakesResponse;
import com.learnflow.backend.mistake.dto.response.MistakeGrammarResponse;
import com.learnflow.backend.mistake.dto.response.MistakeResponse;
import com.learnflow.backend.mistake.engine.MistakeSchedule;
import com.learnflow.backend.mistake.engine.MistakeSchedule.Next;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The mistake book (D60–D62): records exercise mistakes, schedules them and lists them. */
@Service
@Transactional
public class MistakeService {

    /** Largest page of due mistakes one request returns. */
    static final int MAX_DUE_LIMIT = 50;

    /** Largest page of the mistake list. */
    static final int MAX_PAGE_SIZE = 50;

    private final MistakeRepository repository;
    private final CurriculumService curriculumService;
    private final AccountService accountService;

    public MistakeService(
            MistakeRepository repository,
            CurriculumService curriculumService,
            AccountService accountService) {
        this.repository = repository;
        this.curriculumService = curriculumService;
        this.accountService = accountService;
    }

    /** One scored (or skipped, {@code score} null) exercise about a sentence or a kana. */
    public record Scored(Skill skill, Long sentenceId, Long kanaId, Integer score) {}

    /** The sentences and kana of one skill with an open mistake (D55 as changed by D61). */
    public record Targets(Set<Long> sentenceIds, Set<Long> kanaIds) {

        public static final Targets NONE = new Targets(Set.of(), Set.of());
    }

    /**
     * Updates the book after exercises (D60, D61), in order: a wrong answer opens a mistake or
     * brings an open one back tomorrow; an answer while it is due may fix it.
     */
    public void onAttempts(Long userId, List<Scored> attempts, Instant now, LocalDate today) {
        List<Scored> relevant =
                attempts.stream()
                        .filter(a -> a.score() != null)
                        .filter(a -> a.sentenceId() != null || a.kanaId() != null)
                        .toList();
        if (relevant.isEmpty()) {
            return;
        }
        Map<String, Mistake> open = new HashMap<>();
        for (Mistake m :
                repository.findOpenAbout(
                        userId,
                        idsOrNone(relevant.stream().map(Scored::sentenceId)),
                        idsOrNone(relevant.stream().map(Scored::kanaId)))) {
            if (m.getSkill() != null) {
                open.put(key(m.getSkill(), m.getSentenceId(), m.getKanaId()), m);
            }
        }
        Map<Long, String> sentenceLanguages =
                languagesOf(
                        relevant.stream().map(Scored::sentenceId),
                        ids ->
                                curriculumService.getSentences(ids).stream()
                                        .collect(
                                                Collectors.toMap(
                                                        SentenceItemResponse::id,
                                                        SentenceItemResponse::key)));
        Map<Long, String> kanaLanguages =
                languagesOf(
                        relevant.stream().map(Scored::kanaId),
                        ids ->
                                curriculumService.getKana(ids).stream()
                                        .collect(
                                                Collectors.toMap(
                                                        KanaResponse::id, KanaResponse::key)));
        List<Mistake> created = new ArrayList<>();
        for (Scored a : relevant) {
            String key = key(a.skill(), a.sentenceId(), a.kanaId());
            Mistake mistake = open.get(key);
            if (mistake == null) {
                String language =
                        a.sentenceId() != null
                                ? sentenceLanguages.get(a.sentenceId())
                                : kanaLanguages.get(a.kanaId());
                if (MistakeSchedule.isWrong(a.score()) && language != null) {
                    Mistake m =
                            Mistake.exercise(
                                    userId,
                                    language,
                                    a.skill(),
                                    a.sentenceId(),
                                    a.kanaId(),
                                    now,
                                    MistakeSchedule.first(today).dueOn());
                    created.add(m);
                    open.put(key, m);
                }
                continue;
            }
            Next next =
                    MistakeSchedule.after(mistake.getFixes(), mistake.getDueOn(), a.score(), today);
            if (next != null) {
                mistake.apply(next, now);
                if (next.resolved()) {
                    open.remove(key);
                }
            }
        }
        repository.saveAll(created);
    }

    /** A mistake the AI found in a conversation (D67), about a grammar point when one is known. */
    public record AiFound(
            Long grammarPointId, String original, String corrected, String explanation) {}

    /** Saves the AI's mistakes as never-due entries (D67): readable, never put into review. */
    public void recordAiMistakes(Long userId, String language, List<AiFound> found, Instant now) {
        repository.saveAll(
                found.stream()
                        .map(f ->
                                Mistake.fromAi(
                                        userId,
                                        language,
                                        f.grammarPointId(),
                                        f.original(),
                                        f.corrected(),
                                        f.explanation(),
                                        now))
                        .toList());
    }

    /** One of the user's own mistakes; 404 for an unknown id or another user's mistake. */
    @Transactional(readOnly = true)
    public MistakeResponse get(Long userId, Long id) {
        return describe(
                        List.of(
                                repository
                                        .findByIdAndUserId(id, userId)
                                        .orElseThrow(() ->
                                                new NotFoundException("Mistake not found: " + id))))
                .getFirst();
    }

    /** Up to {@code limit} mistakes due today (clamped to 1–{@value #MAX_DUE_LIMIT}). */
    @Transactional(readOnly = true)
    public DueMistakesResponse due(Long userId, int limit) {
        LocalDate today = accountService.today(userId);
        List<Mistake> due =
                repository
                        .findByUserIdAndLanguageCodeAndResolvedAtIsNullAndDueOnLessThanEqualOrderByDueOnAscIdAsc(
                                userId,
                                accountService.studyLanguage(userId),
                                today,
                                PageRequest.of(0, Math.clamp(limit, 1, MAX_DUE_LIMIT)));
        return new DueMistakesResponse(dueCount(userId, today), describe(due));
    }

    /** How many mistakes of the studied language are due on {@code today} (D70). */
    @Transactional(readOnly = true)
    public long dueCount(Long userId, LocalDate today) {
        return repository.countByUserIdAndLanguageCodeAndResolvedAtIsNullAndDueOnLessThanEqual(
                userId, accountService.studyLanguage(userId), today);
    }

    /** Open (most recently wrong first) or fixed (most recently fixed first) mistakes. */
    @Transactional(readOnly = true)
    public PageResponse<MistakeResponse> list(Long userId, boolean resolved, int page, int size) {
        PageRequest request = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, MAX_PAGE_SIZE));
        String language = accountService.studyLanguage(userId);
        Page<Mistake> found =
                resolved
                        ? repository
                                .findByUserIdAndLanguageCodeAndResolvedAtIsNotNullOrderByResolvedAtDescIdDesc(
                                        userId, language, request)
                        : repository
                                .findByUserIdAndLanguageCodeAndResolvedAtIsNullOrderByLastWrongAtDescIdDesc(
                                        userId, language, request);
        List<MistakeResponse> content = describe(found.getContent());
        return new PageResponse<>(
                content,
                found.getNumber(),
                found.getSize(),
                found.getTotalElements(),
                found.getTotalPages());
    }

    /** Open exercise mistakes per skill; skills without any are absent. */
    @Transactional(readOnly = true)
    public Map<Skill, Integer> openCounts(Long userId) {
        Map<Skill, Integer> counts = new EnumMap<>(Skill.class);
        for (Object[] row :
                repository.countOpenBySkill(userId, accountService.studyLanguage(userId))) {
            counts.put((Skill) row[0], ((Number) row[1]).intValue());
        }
        return counts;
    }

    /** Open mistakes per grammar point (D64); points without any are absent. */
    @Transactional(readOnly = true)
    public Map<Long, Integer> openCountsByGrammarPoint(Long userId) {
        Map<Long, Integer> counts = new HashMap<>();
        for (Object[] row : repository.countOpenByGrammarPoint(userId)) {
            counts.put((Long) row[0], ((Number) row[1]).intValue());
        }
        return counts;
    }

    /** The sentences and kana with an open mistake in one skill. */
    @Transactional(readOnly = true)
    public Targets openTargets(Long userId, Skill skill) {
        List<Mistake> open =
                repository.findByUserIdAndLanguageCodeAndSkillAndResolvedAtIsNullAndDueOnIsNotNull(
                        userId, accountService.studyLanguage(userId), skill);
        return new Targets(
                open.stream()
                        .map(Mistake::getSentenceId)
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet()),
                open.stream()
                        .map(Mistake::getKanaId)
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet()));
    }

    /** Language of each item by id, from the keys {@code fetch} returns (D18 key prefix). */
    private Map<Long, String> languagesOf(
            Stream<Long> ids, Function<Collection<Long>, Map<Long, String>> fetch) {
        Set<Long> wanted = ids.filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, String> languages = new HashMap<>();
        if (!wanted.isEmpty()) {
            fetch.apply(wanted)
                    .forEach((id, key) -> languages.put(id, curriculumService.languageOfKey(key)));
        }
        return languages;
    }

    /** Loads what each mistake is about, three queries for the whole list. */
    private List<MistakeResponse> describe(List<Mistake> mistakes) {
        Map<Long, SentenceItemResponse> sentences =
                load(
                        mistakes,
                        Mistake::getSentenceId,
                        curriculumService::getSentences,
                        SentenceItemResponse::id);
        Map<Long, KanaResponse> kana =
                load(mistakes, Mistake::getKanaId, curriculumService::getKana, KanaResponse::id);
        Map<Long, GrammarItemResponse> grammar =
                load(
                        mistakes,
                        Mistake::getGrammarPointId,
                        curriculumService::getGrammarPoints,
                        GrammarItemResponse::id);
        return mistakes.stream()
                .map(m -> {
                    GrammarItemResponse g = grammar.get(m.getGrammarPointId());
                    return new MistakeResponse(
                            m.getId(),
                            m.getSource(),
                            m.getSkill(),
                            sentences.get(m.getSentenceId()),
                            kana.get(m.getKanaId()),
                            g == null
                                    ? null
                                    : new MistakeGrammarResponse(
                                            g.key(), g.pattern(), g.meaningVi()),
                            m.getOriginal(),
                            m.getCorrected(),
                            m.getExplanation(),
                            m.getTimesWrong(),
                            m.getFixes(),
                            m.getLastWrongAt(),
                            m.getDueOn(),
                            m.getResolvedAt());
                })
                .toList();
    }

    private static <T> Map<Long, T> load(
            List<Mistake> mistakes,
            Function<Mistake, Long> id,
            Function<Collection<Long>, List<T>> fetch,
            Function<T, Long> idOf) {
        Set<Long> ids =
                mistakes.stream().map(id).filter(Objects::nonNull).collect(Collectors.toSet());
        // A HashMap: get(null) for a mistake without this kind of target must return null.
        Map<Long, T> byId = new HashMap<>();
        if (!ids.isEmpty()) {
            fetch.apply(ids).forEach(item -> byId.put(idOf.apply(item), item));
        }
        return byId;
    }

    private static String key(Skill skill, Long sentenceId, Long kanaId) {
        return skill + (sentenceId != null ? ":s" + sentenceId : ":k" + kanaId);
    }

    /** The non-null ids, or a list no row matches: an empty IN list is not portable JPQL. */
    private static List<Long> idsOrNone(java.util.stream.Stream<Long> ids) {
        List<Long> present = ids.filter(Objects::nonNull).distinct().toList();
        return present.isEmpty() ? List.of(-1L) : present;
    }
}
