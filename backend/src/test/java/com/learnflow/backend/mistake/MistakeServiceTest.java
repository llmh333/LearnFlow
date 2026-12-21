package com.learnflow.backend.mistake;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.web.PageResponse;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.mistake.MistakeService.Scored;
import com.learnflow.backend.mistake.domain.Mistake;
import com.learnflow.backend.mistake.dto.response.MistakeResponse;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import org.assertj.core.groups.Tuple;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.PageImpl;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class MistakeServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-16T03:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);

    @Mock private MistakeRepository repository;
    @Mock private CurriculumService curriculumService;
    @Mock private AccountService accountService;

    @BeforeEach
    void languages() {
        when(accountService.studyLanguage(1L)).thenReturn("ja");
        when(curriculumService.languageOfKey(anyString())).thenReturn("ja");
        when(curriculumService.getSentences(anyCollection()))
                .thenAnswer(inv -> {
                    Collection<Long> ids = inv.getArgument(0);
                    return ids.stream()
                            .map(id ->
                                    new SentenceItemResponse(
                                            id, "ja.s" + id, "文", "ぶん", null, "Câu"))
                            .toList();
                });
        when(curriculumService.getKana(anyCollection()))
                .thenAnswer(inv -> {
                    Collection<Long> ids = inv.getArgument(0);
                    return ids.stream()
                            .map(id ->
                                    new KanaResponse(
                                            id, "ja.kana" + id, "あ", "a", null, null, "a", 1))
                            .toList();
                });
    }

    private MistakeService service() {
        return new MistakeService(repository, curriculumService, accountService);
    }

    @SuppressWarnings("unchecked")
    private List<Mistake> saved() {
        ArgumentCaptor<List<Mistake>> captor = ArgumentCaptor.forClass(List.class);
        verify(repository).saveAll(captor.capture());
        return captor.getValue();
    }

    @Test
    void wrongAnswer_opensAMistakeDueTomorrow_rightAndSkippedOnesDoNot() {
        when(repository.findOpenAbout(eq(1L), anyCollection(), anyCollection()))
                .thenReturn(List.of());

        service()
                .onAttempts(
                        1L,
                        List.of(
                                new Scored(Skill.SPEAKING, 7L, null, 30),
                                new Scored(Skill.SPEAKING, 8L, null, 90),
                                new Scored(Skill.SPEAKING, 9L, null, null),
                                new Scored(Skill.READING, null, 3L, 0)),
                        NOW,
                        TODAY);

        assertThat(saved())
                .extracting(
                        Mistake::getSkill,
                        Mistake::getSentenceId,
                        Mistake::getKanaId,
                        Mistake::getDueOn)
                .containsExactly(
                        Tuple.tuple(Skill.SPEAKING, 7L, null, TODAY.plusDays(1)),
                        Tuple.tuple(Skill.READING, null, 3L, TODAY.plusDays(1)));
    }

    @Test
    void sameItemTwiceInOneSession_isOneMistake_andTheRetryDoesNotFixIt() {
        when(repository.findOpenAbout(eq(1L), anyCollection(), anyCollection()))
                .thenReturn(List.of());

        service()
                .onAttempts(
                        1L,
                        List.of(
                                new Scored(Skill.WRITING, 7L, null, 10),
                                new Scored(Skill.WRITING, 7L, null, 100)),
                        NOW,
                        TODAY);

        List<Mistake> created = saved();
        assertThat(created).hasSize(1);
        assertThat(created.getFirst().getFixes()).isZero();
        assertThat(created.getFirst().getDueOn()).isEqualTo(TODAY.plusDays(1));
    }

    @Test
    void dueMistake_answeredRight_isFixedOnce_andTwiceResolves() {
        Mistake open = Mistake.exercise(1L, "ja", Skill.LISTENING, 7L, null, NOW, TODAY);
        when(repository.findOpenAbout(eq(1L), anyCollection(), anyCollection()))
                .thenReturn(List.of(open));

        service().onAttempts(1L, List.of(new Scored(Skill.LISTENING, 7L, null, 100)), NOW, TODAY);
        assertThat(open.getFixes()).isEqualTo(1);
        assertThat(open.getDueOn()).isEqualTo(TODAY.plusDays(3));

        service()
                .onAttempts(
                        1L,
                        List.of(new Scored(Skill.LISTENING, 7L, null, 100)),
                        NOW,
                        TODAY.plusDays(3));
        assertThat(open.getResolvedAt()).isEqualTo(NOW);
        assertThat(open.getDueOn()).isNull();
    }

    @Test
    void openMistakeOfAnotherSkill_isNotTouched() {
        Mistake open = Mistake.exercise(1L, "ja", Skill.LISTENING, 7L, null, NOW, TODAY);
        when(repository.findOpenAbout(eq(1L), anyCollection(), anyCollection()))
                .thenReturn(new ArrayList<>(List.of(open)));

        service().onAttempts(1L, List.of(new Scored(Skill.READING, 7L, null, 100)), NOW, TODAY);

        assertThat(open.getFixes()).isZero();
        assertThat(open.getDueOn()).isEqualTo(TODAY);
    }

    @Test
    void nothingScored_touchesNothing() {
        service().onAttempts(1L, List.of(new Scored(Skill.READING, 7L, null, null)), NOW, TODAY);

        verify(repository, never()).findOpenAbout(any(), anyCollection(), anyCollection());
        verify(repository, never()).saveAll(any());
    }

    @Test
    void list_describesMistakesWithOnlyOneKindOfTarget() {
        Mistake aboutSentence = Mistake.exercise(1L, "ja", Skill.LISTENING, 7L, null, NOW, TODAY);
        when(repository.findByUserIdAndLanguageCodeAndResolvedAtIsNullOrderByLastWrongAtDescIdDesc(
                        eq(1L), eq("ja"), any()))
                .thenReturn(new PageImpl<>(List.of(aboutSentence)));
        when(curriculumService.getSentences(anyCollection()))
                .thenReturn(List.of(new SentenceItemResponse(7L, "s7", "文", "ぶん", null, "Câu")));

        PageResponse<MistakeResponse> page = service().list(1L, false, 0, 20);

        assertThat(page.content())
                .singleElement()
                .satisfies(m -> {
                    assertThat(m.sentence().id()).isEqualTo(7L);
                    assertThat(m.kana()).isNull();
                    assertThat(m.grammar()).isNull();
                });
    }
}
