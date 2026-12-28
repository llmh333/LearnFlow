package com.learnflow.backend.feedback;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.common.error.TooManyRequestsException;
import com.learnflow.backend.feedback.domain.Feedback;
import com.learnflow.backend.feedback.domain.FeedbackCategory;
import com.learnflow.backend.feedback.dto.request.CreateFeedbackRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class FeedbackServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T03:00:00Z");
    private static final CreateFeedbackRequest REQUEST =
            new CreateFeedbackRequest(FeedbackCategory.CONTENT, "  Sai nghĩa  ", "/lessons/x");

    private final FeedbackRepository repository = mock(FeedbackRepository.class);
    private final FeedbackService service =
            new FeedbackService(repository, Clock.fixed(NOW, ZoneOffset.UTC));

    @Test
    void create_storesTheTrimmedMessage() {
        service.create(1L, REQUEST);

        ArgumentCaptor<Feedback> saved = ArgumentCaptor.forClass(Feedback.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getMessage()).isEqualTo("Sai nghĩa");
        assertThat(saved.getValue().getPage()).isEqualTo("/lessons/x");
        assertThat(saved.getValue().getCreatedAt()).isEqualTo(NOW);
    }

    @Test
    void create_overTheDailyLimit_isRefused() {
        when(repository.countByUserIdAndCreatedAtAfter(1L, NOW.minusSeconds(24 * 3600)))
                .thenReturn((long) FeedbackService.MAX_PER_DAY);

        assertThatThrownBy(() -> service.create(1L, REQUEST))
                .isInstanceOf(TooManyRequestsException.class);
        verify(repository, never()).save(any());
    }
}
