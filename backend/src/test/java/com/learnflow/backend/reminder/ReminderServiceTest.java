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
import com.learnflow.backend.push.PushMessage;
import com.learnflow.backend.push.PushService;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ReminderServiceTest {

    private final AccountService account = mock(AccountService.class);
    private final AuthService auth = mock(AuthService.class);
    private final ProgressService progress = mock(ProgressService.class);
    private final PushService push = mock(PushService.class);
    private final ReminderMailer mailer = mock(ReminderMailer.class);
    private final ReminderService service =
            new ReminderService(account, auth, progress, push, mailer);

    private static TodayResponse today(int minutes, int streak, boolean allDone) {
        return today(minutes, streak, allDone, streak > 0 ? 1 : null);
    }

    private static TodayResponse today(int minutes, int streak, boolean allDone, Integer daysAway) {
        return new TodayResponse(
                LocalDate.of(2026, 12, 23),
                10,
                minutes,
                new StreakResponse(streak, minutes > 0, false),
                null,
                null,
                List.of(),
                allDone,
                daysAway,
                false);
    }

    @BeforeEach
    void everyoneWantsEmail() {
        when(account.wantsReminderEmail(any())).thenReturn(true);
    }

    @Test
    void aBrowserThatTookTheReminderSavesTheEmail() {
        when(push.subscribedUserIds()).thenReturn(Set.of(7L));
        when(account.remindersDue(Set.of(7L))).thenReturn(List.of(7L));
        when(progress.today(7L)).thenReturn(today(0, 5, false));
        when(push.send(eq(7L), any())).thenReturn(true);

        assertThat(service.sendDue()).isEqualTo(1);

        verify(push)
                .send(
                        7L,
                        new PushMessage(
                                "Giữ chuỗi 5 ngày của bạn nhé!",
                                "Bài hôm nay khoảng 10 phút.",
                                "/today"));
        verify(mailer, never()).send(any(), any(), any());
    }

    @Test
    void aFailedPushFallsBackToEmailOnlyIfTheLearnerWantsIt() {
        when(push.subscribedUserIds()).thenReturn(Set.of(7L, 8L));
        when(account.remindersDue(Set.of(7L, 8L))).thenReturn(List.of(7L, 8L));
        when(account.wantsReminderEmail(8L)).thenReturn(false);
        when(progress.today(any())).thenReturn(today(0, 0, false));
        when(auth.contact(7L)).thenReturn(new AuthService.Contact("lan@example.com", "Lan"));

        assertThat(service.sendDue()).isEqualTo(1);

        verify(mailer).send(eq("lan@example.com"), any(), any());
        verify(auth, never()).contact(8L);
    }

    @ParameterizedTest
    @CsvSource({"2,1", "3,1", "4,0", "7,1", "8,0", "14,1", "30,1", "31,0"})
    void aLearnerWhoStoppedIsInvitedBackOnAFewDaysOnly(int daysAway, int reminders) {
        when(account.remindersDue(any())).thenReturn(List.of(7L));
        when(progress.today(7L)).thenReturn(today(0, 0, false, daysAway));
        when(auth.contact(7L)).thenReturn(new AuthService.Contact("lan@example.com", "Lan"));

        assertThat(service.sendDue()).isEqualTo(reminders);
    }

    @Test
    void theInvitationBackOpensAShortReview() {
        TodayResponse away = today(0, 0, false, 7);

        assertThat(ReminderText.push(away).url()).isEqualTo("/review?limit=5");
        assertThat(ReminderText.subject(away)).contains("Quay lại");
        assertThat(ReminderText.body("Lan", away)).contains("7 ngày").contains("5 thẻ");
    }

    @Test
    void sendsToALearnerWhoHasNotStudiedAndMarksTheDay() {
        when(account.remindersDue(any())).thenReturn(List.of(7L));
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
        when(account.remindersDue(any())).thenReturn(List.of(7L));
        when(progress.today(7L)).thenReturn(today(3, 5, false));

        assertThat(service.sendDue()).isZero();

        verify(account).markReminderHandled(7L);
        verify(mailer, never()).send(any(), any(), any());
    }

    @Test
    void oneFailureDoesNotStopTheOthers() {
        when(account.remindersDue(any())).thenReturn(List.of(1L, 2L));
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
        assertThat(ReminderText.body("Lan", today(0, 5, false)))
                .contains("Xin chào Lan")
                .contains("Chuỗi 5 ngày")
                .contains("10 phút");
        assertThat(ReminderText.body("Lan", today(0, 0, false))).contains("chuỗi ngày mới");
    }
}
