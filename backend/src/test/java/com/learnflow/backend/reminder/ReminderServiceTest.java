package com.learnflow.backend.reminder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.auth.AuthService;
import com.learnflow.backend.learning.ProgressService;
import com.learnflow.backend.learning.dto.response.StreakResponse;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class ReminderServiceTest {

    private final AccountService account = mock(AccountService.class);
    private final AuthService auth = mock(AuthService.class);
    private final ProgressService progress = mock(ProgressService.class);
    private final ReminderMailer mailer = mock(ReminderMailer.class);
    private final ReminderService service = new ReminderService(account, auth, progress, mailer);

    private static TodayResponse today(int minutes, int streak, boolean allDone) {
        return new TodayResponse(
                LocalDate.of(2026, 12, 23),
                10,
                minutes,
                new StreakResponse(streak, minutes > 0, false),
                null,
                null,
                List.of(),
                allDone);
    }

    @Test
    void sendsToALearnerWhoHasNotStudiedAndMarksTheDay() {
        when(account.remindersDue()).thenReturn(List.of(7L));
        when(progress.today(7L)).thenReturn(today(0, 5, false));
        when(auth.contact(7L)).thenReturn(new AuthService.Contact("lan@example.com", "Lan"));

        assertThat(service.sendDue()).isEqualTo(1);

        verify(account).markReminderHandled(7L);
        verify(mailer)
                .send(
                        eq("lan@example.com"),
                        eq("LearnFlow - Giữ chuỗi 5 ngày của bạn nhé!"),
                        any());
    }

    @Test
    void skipsALearnerWhoAlreadyStudiedButStillMarksTheDay() {
        when(account.remindersDue()).thenReturn(List.of(7L));
        when(progress.today(7L)).thenReturn(today(3, 5, false));

        assertThat(service.sendDue()).isZero();

        verify(account).markReminderHandled(7L);
        verify(mailer, never()).send(any(), any(), any());
    }

    @Test
    void oneFailureDoesNotStopTheOthers() {
        when(account.remindersDue()).thenReturn(List.of(1L, 2L));
        when(progress.today(1L)).thenThrow(new IllegalStateException("boom"));
        when(progress.today(2L)).thenReturn(today(0, 0, false));
        when(auth.contact(2L)).thenReturn(new AuthService.Contact("mark@example.com", "Mark"));

        assertThat(service.sendDue()).isEqualTo(1);
        verify(mailer)
                .send(
                        eq("mark@example.com"),
                        eq("LearnFlow - Hôm nay bạn học một chút nhé?"),
                        any());
    }

    @Test
    void bodyNamesTheGoalAndTheStreak() {
        assertThat(ReminderService.body("Lan", today(0, 5, false)))
                .contains("Xin chào Lan")
                .contains("Chuỗi 5 ngày")
                .contains("10 phút");
        assertThat(ReminderService.body("Lan", today(0, 0, false))).contains("chuỗi ngày mới");
    }
}
