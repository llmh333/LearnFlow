package com.learnflow.backend.practice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.curriculum.domain.PassageKind;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse.LineResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.SkillService;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.learning.dto.request.SkillAttemptsRequest.Attempt;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolDialogueResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolKanaResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.PoolSentenceResponse;
import com.learnflow.backend.learning.dto.response.PracticePoolResponse.UnitOptionResponse;
import com.learnflow.backend.learning.engine.SkillScorer;
import com.learnflow.backend.learning.engine.SkillScorer.Total;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.mistake.MistakeService.Targets;
import com.learnflow.backend.practice.domain.PracticeSource;
import com.learnflow.backend.practice.dto.request.PracticeSessionRequest;
import com.learnflow.backend.practice.dto.response.DialogueResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse.SkillCardResponse;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.LongStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PracticeServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 15);

    @Mock private LearningService learningService;
    @Mock private SkillService skillService;
    @Mock private MistakeService mistakeService;
    @Mock private AccountService accountService;

    private PracticeService service() {
        return new PracticeService(learningService, skillService, mistakeService, accountService);
    }

    private static SentenceItemResponse sentence(long id) {
        return new SentenceItemResponse(id, "s" + id, "文" + id + "。", "ぶん", null, "Câu " + id);
    }

    private static KanaResponse kana(long id) {
        return new KanaResponse(id, "k" + id, "あ", "a", null, null, "a", (int) id);
    }

    /** Sentences 1–12 in unit u1 and 13–15 in unit u2, kana 1–3 in the kana unit. */
    private static PracticePoolResponse n5Pool() {
        List<PoolSentenceResponse> sentences = new ArrayList<>();
        LongStream.rangeClosed(1, 12)
                .forEach(id -> sentences.add(new PoolSentenceResponse("u1", sentence(id))));
        LongStream.rangeClosed(13, 15)
                .forEach(id -> sentences.add(new PoolSentenceResponse("u2", sentence(id))));
        return new PracticePoolResponse(
                List.of(
                        new UnitOptionResponse("k", "Kana", "Kana"),
                        new UnitOptionResponse("u1", "U1", "N5"),
                        new UnitOptionResponse("u2", "U2", "N5")),
                sentences,
                LongStream.rangeClosed(1, 3)
                        .mapToObj(id -> new PoolKanaResponse("k", kana(id)))
                        .toList(),
                List.of());
    }

    private static PracticePoolResponse kanaPool() {
        return new PracticePoolResponse(
                List.of(new UnitOptionResponse("k", "Kana", "Kana")),
                List.of(),
                LongStream.rangeClosed(1, 3)
                        .mapToObj(id -> new PoolKanaResponse("k", kana(id)))
                        .toList(),
                List.of());
    }

    @BeforeEach
    void setUp() {
        when(accountService.today(1L)).thenReturn(TODAY);
        when(learningService.practicePool(1L)).thenReturn(n5Pool());
        when(skillService.scores(eq(1L), eq(TODAY), anyInt()))
                .thenReturn(SkillScorer.scores(Map.of()));
    }

    private static String errorField(Runnable call) {
        try {
            call.run();
        } catch (BadRequestException e) {
            return e.getErrors().keySet().iterator().next();
        }
        throw new AssertionError("expected a 400");
    }

    @Test
    void session_badParameters_are400WithTheirField() {
        assertThat(errorField(() -> service().session(1L, Skill.READING, 7, null, null)))
                .isEqualTo("size");
        assertThat(errorField(() -> service().session(1L, Skill.READING, null, "random", null)))
                .isEqualTo("source");
        assertThat(errorField(() -> service().session(1L, Skill.READING, null, "unit", null)))
                .isEqualTo("unit");
        assertThat(errorField(() -> service().session(1L, Skill.READING, null, "UNIT", "u9")))
                .isEqualTo("unit");
    }

    @Test
    void session_defaultsToTenMixedSentences_neverPractisedFirst() {
        when(skillService.sentenceTotals(eq(1L), eq(Skill.READING), any()))
                .thenReturn(Map.of(1L, new Total(100, 1), 2L, new Total(90, 1)));

        PracticeResponse session = service().session(1L, Skill.READING, null, null, null);

        assertThat(session.source()).isEqualTo(PracticeSource.MIXED);
        assertThat(session.kana()).isEmpty();
        assertThat(session.sentences())
                .extracting(SentenceItemResponse::id)
                .hasSize(10)
                .startsWith(3L, 4L)
                .doesNotContain(1L, 2L);
    }

    @Test
    void session_unit_onlyThatUnitsSentences() {
        PracticeResponse session = service().session(1L, Skill.WRITING, 5, "unit", "u2");

        assertThat(session.sentences())
                .extracting(SentenceItemResponse::id)
                .containsExactly(13L, 14L, 15L);
    }

    @Test
    void session_mistakes_onlyOpenMistakesOfTheBook() {
        when(mistakeService.openTargets(1L, Skill.SPEAKING))
                .thenReturn(new Targets(Set.of(4L, 14L), Set.of()));
        when(mistakeService.openTargets(1L, Skill.READING)).thenReturn(Targets.NONE);

        assertThat(service().session(1L, Skill.SPEAKING, 20, "mistakes", null).sentences())
                .extracting(SentenceItemResponse::id)
                .containsExactlyInAnyOrder(4L, 14L);
        assertThat(service().session(1L, Skill.READING, 20, "mistakes", null).sentences())
                .isEmpty();
    }

    @Test
    void session_kanaOnly_givesKanaForListening_andNothingForSpeaking() {
        when(learningService.practicePool(1L)).thenReturn(kanaPool());

        PracticeResponse listening = service().session(1L, Skill.LISTENING, 5, null, null);
        assertThat(listening.sentences()).isEmpty();
        assertThat(listening.kana()).extracting(KanaResponse::id).containsExactly(1L, 2L, 3L);

        PracticeResponse speaking = service().session(1L, Skill.SPEAKING, 5, null, null);
        assertThat(speaking.sentences()).isEmpty();
        assertThat(speaking.kana()).isEmpty();
    }

    @Test
    void singleWords_neverTakeThePlaceOfKana_andComeBackOnlyAsMistakes() {
        var word = new SentenceItemResponse(9L, "w", "おちゃ", "おちゃ", null, "trà");
        PracticePoolResponse kana = kanaPool();
        when(learningService.practicePool(1L))
                .thenReturn(
                        new PracticePoolResponse(
                                kana.units(),
                                List.of(new PoolSentenceResponse("k", word)),
                                kana.kana(),
                                List.of()));
        when(mistakeService.openTargets(1L, Skill.LISTENING))
                .thenReturn(new Targets(Set.of(9L), Set.of()));

        assertThat(service().session(1L, Skill.LISTENING, 5, null, null).kana()).hasSize(3);
        assertThat(service().session(1L, Skill.LISTENING, 5, "mistakes", null).sentences())
                .containsExactly(word);
        assertThat(service().overview(1L).skills().getFirst().open()).isFalse();
    }

    @Test
    void session_kanaUnit_givesItsKana_evenWithSentencesElsewhere() {
        assertThat(service().session(1L, Skill.READING, 5, "unit", "k").kana()).hasSize(3);
    }

    @Test
    void overview_kanaOnly_locksSpeaking_suggestsTheFirstOpenSkill_andCountsMistakes() {
        when(learningService.practicePool(1L)).thenReturn(kanaPool());
        when(mistakeService.openCounts(1L)).thenReturn(Map.of(Skill.WRITING, 2));
        when(skillService.scores(1L, TODAY, 30))
                .thenReturn(SkillScorer.scores(Map.of(Skill.WRITING, new Total(60, 2))));

        PracticeOverviewResponse overview = service().overview(1L);

        assertThat(overview.skills())
                .containsExactly(
                        new SkillCardResponse(Skill.SPEAKING, null, 0, false, 0, false),
                        new SkillCardResponse(Skill.LISTENING, null, 0, true, 0, true),
                        new SkillCardResponse(Skill.READING, null, 0, true, 0, false),
                        new SkillCardResponse(Skill.WRITING, 30, 2, true, 2, false));
        assertThat(overview.units()).extracting(UnitOptionResponse::key).containsExactly("k");
        assertThat(overview.dialogues()).isZero();
    }

    @Test
    void dialogues_bestScoreIsTheAverageOfTheBestSpokenLines() {
        PassageResponse passage =
                new PassageResponse(
                        "p",
                        PassageKind.DIALOGUE,
                        "Chào",
                        List.of(
                                new LineResponse("Mai", sentence(1)),
                                new LineResponse("Tanaka", sentence(2)),
                                new LineResponse("Mai", sentence(3))),
                        List.of(),
                        null,
                        List.of());
        when(learningService.practicePool(1L))
                .thenReturn(
                        new PracticePoolResponse(
                                List.of(),
                                List.of(),
                                List.of(),
                                List.of(new PoolDialogueResponse("l1", "Bài 1", passage))));
        when(skillService.bestScores(eq(1L), eq(Skill.SPEAKING), any()))
                .thenReturn(Map.of(1L, 90, 3L, 71));

        assertThat(service().dialogues(1L))
                .containsExactly(new DialogueResponse("l1", "Bài 1", passage, 81));
        when(skillService.bestScores(eq(1L), eq(Skill.SPEAKING), any())).thenReturn(Map.of());
        assertThat(service().dialogues(1L).getFirst().bestScore()).isNull();
    }

    @Test
    void finish_recordsTheAttemptsWithoutLessons_andThePracticeTime() {
        service()
                .finish(
                        1L,
                        new PracticeSessionRequest(
                                300,
                                List.of(
                                        new Attempt(Skill.SPEAKING, "l1", 4L, null, 80),
                                        new Attempt(Skill.READING, null, null, 2L, null))));

        verify(skillService)
                .record(
                        1L,
                        List.of(
                                new Attempt(Skill.SPEAKING, null, 4L, null, 80),
                                new Attempt(Skill.READING, null, null, 2L, null)));
        verify(learningService).recordPractice(1L, 300);
    }
}
