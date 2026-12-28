package com.learnflow.backend.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.ai.domain.AiOperation;
import com.learnflow.backend.ai.domain.AiTokenUsage;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataAccessResourceFailureException;

class AiTokenUsageServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T03:00:00Z");

    private final AiTokenUsageRepository repository = mock(AiTokenUsageRepository.class);
    private final AiTokenUsageService service =
            new AiTokenUsageService(repository, Clock.fixed(NOW, ZoneOffset.UTC));

    @Test
    void record_storesTheTokensOfOneCall() {
        service.record("test-model", AiOperation.CONVERSATION, 812, 44);

        ArgumentCaptor<AiTokenUsage> saved = ArgumentCaptor.forClass(AiTokenUsage.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getInputTokens()).isEqualTo(812);
        assertThat(saved.getValue().getOutputTokens()).isEqualTo(44);
        assertThat(saved.getValue().getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void record_withoutReportedUsage_storesNothing() {
        service.record("test-model", AiOperation.CONVERSATION, 0, 0);

        verify(repository, never()).save(any());
    }

    @Test
    void record_whenTheDatabaseFails_doesNotBreakTheAnswer() {
        when(repository.save(any())).thenThrow(new DataAccessResourceFailureException("down"));

        assertThatCode(() -> service.record("test-model", AiOperation.EXAMPLES, 1, 1))
                .doesNotThrowAnyException();
    }
}
