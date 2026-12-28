package com.learnflow.backend.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import com.learnflow.backend.account.domain.UserProfile;
import com.learnflow.backend.account.dto.request.UpdateProfileRequest;
import com.learnflow.backend.account.dto.response.ProfileResponse;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.language.LanguageService;
import com.learnflow.backend.language.domain.Language;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    /** 17:30 UTC on 1 Jan is already 00:30 on 2 Jan in Vietnam (UTC+7). */
    private static final Instant NOW = Instant.parse("2026-01-01T17:30:00Z");

    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private static final Language JA = new Language("ja", "Japanese", true, "ja-JP");
    private static final Language EN = new Language("en", "English", true, "en-US");

    @Mock private UserProfileRepository profileRepository;
    @Mock private LanguageService languageService;

    private AccountService service() {
        return new AccountService(profileRepository, languageService, CLOCK);
    }

    private void givenProfile(String timezone) {
        when(profileRepository.findById(1L))
                .thenReturn(
                        Optional.of(
                                new UserProfile(1L, timezone, (short) 10, (short) 10, JA, NOW)));
    }

    @Test
    void today_followsTheUsersTimezoneNotUtc() {
        givenProfile("Asia/Ho_Chi_Minh");

        assertThat(service().today(1L)).isEqualTo(LocalDate.of(2026, 1, 2));
    }

    @Test
    void today_inUtcZoneIsStillTheFirst() {
        givenProfile("UTC");

        assertThat(service().today(1L)).isEqualTo(LocalDate.of(2026, 1, 1));
    }

    @Test
    void startOfToday_isLocalMidnightAsAnInstant() {
        givenProfile("Asia/Ho_Chi_Minh");

        assertThat(service().startOfToday(1L)).isEqualTo(Instant.parse("2026-01-01T17:00:00Z"));
    }

    @Test
    void createProfile_rejectsAnOffsetInsteadOfARegion() {
        assertThatThrownBy(() -> service().createProfile(1L, "+07:00"))
                .isInstanceOfSatisfying(
                        BadRequestException.class,
                        e -> assertThat(e.getErrors()).containsKey("timezone"));
    }

    @Test
    void updateProfile_rejectsDailyMinutesOutsideTheAllowedSet() {
        givenProfile("Asia/Ho_Chi_Minh");

        assertThatThrownBy(() ->
                        service()
                                .updateProfile(
                                        1L,
                                        new UpdateProfileRequest(
                                                null, null, 7, null, null, null, null)))
                .isInstanceOfSatisfying(
                        BadRequestException.class,
                        e -> assertThat(e.getErrors()).containsKey("dailyMinutes"));
    }

    @Test
    void updateProfile_changesOnlyGivenFields() {
        givenProfile("Asia/Ho_Chi_Minh");

        var response =
                service()
                        .updateProfile(
                                1L,
                                new UpdateProfileRequest(null, null, 15, null, null, null, null));

        assertThat(response.dailyMinutes()).isEqualTo(15);
        assertThat(response.dailyNewItems()).isEqualTo(10);
        assertThat(response.timezone()).isEqualTo("Asia/Ho_Chi_Minh");
    }

    @Test
    void updateProfile_choosingALanguageEndsTheOnboarding() {
        givenProfile("Asia/Ho_Chi_Minh");
        when(languageService.findEnabled("en")).thenReturn(Optional.of(EN));

        var response =
                service()
                        .updateProfile(
                                1L,
                                new UpdateProfileRequest(null, null, 10, null, "en", null, null));

        assertThat(response.goal()).isNull();
        assertThat(response.onboardedAt()).isEqualTo(NOW);
    }

    @Test
    void updateProfile_otherChangesDoNotEndTheOnboarding() {
        givenProfile("Asia/Ho_Chi_Minh");

        var response =
                service()
                        .updateProfile(
                                1L,
                                new UpdateProfileRequest(null, null, 15, null, null, null, null));

        assertThat(response.onboardedAt()).isNull();
    }

    @Test
    void updateProfile_switchesToAnEnabledStudyLanguage() {
        givenProfile("Asia/Ho_Chi_Minh");
        when(languageService.findEnabled("en")).thenReturn(Optional.of(EN));

        var response =
                service()
                        .updateProfile(
                                1L,
                                new UpdateProfileRequest(null, null, null, null, "en", null, null));

        assertThat(response.studyLanguage()).isEqualTo("en");
    }

    @Test
    void updateProfile_rejectsALanguageTheAppDoesNotTeach() {
        givenProfile("Asia/Ho_Chi_Minh");
        when(languageService.findEnabled("xx")).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                        service()
                                .updateProfile(
                                        1L,
                                        new UpdateProfileRequest(
                                                null, null, null, null, "xx", null, null)))
                .isInstanceOfSatisfying(
                        BadRequestException.class,
                        e -> assertThat(e.getErrors()).containsKey("studyLanguage"));
    }

    @Test
    void studyLanguage_isTheProfilesLanguageCode() {
        givenProfile("UTC");

        assertThat(service().studyLanguage(1L)).isEqualTo("ja");
    }

    @Test
    void remindersDue_atTheLearnersLocalHour_onceADay() {
        // 17:30 UTC = 00:30 in Vietnam, 17:30 in UTC.
        UserProfile vn = new UserProfile(1L, "Asia/Ho_Chi_Minh", (short) 10, (short) 10, JA, NOW);
        vn.setReminderEnabled(true);
        vn.setReminderHour((short) 0);
        UserProfile utc = new UserProfile(2L, "UTC", (short) 10, (short) 10, JA, NOW);
        utc.setReminderEnabled(true);
        utc.setReminderHour((short) 17);
        UserProfile sent = new UserProfile(3L, "UTC", (short) 10, (short) 10, JA, NOW);
        sent.setReminderEnabled(true);
        sent.setReminderHour((short) 17);
        sent.setReminderSentOn(LocalDate.of(2026, 1, 1));
        UserProfile otherHour = new UserProfile(4L, "UTC", (short) 10, (short) 10, JA, NOW);
        otherHour.setReminderEnabled(true);
        otherHour.setReminderHour((short) 20);
        when(profileRepository.findForReminders(Set.of(9L)))
                .thenReturn(List.of(vn, utc, sent, otherHour));

        assertThat(service().remindersDue(Set.of(9L))).containsExactly(1L, 2L);
    }

    @Test
    void markReminderHandled_recordsTheLearnersToday() {
        UserProfile vn = new UserProfile(1L, "Asia/Ho_Chi_Minh", (short) 10, (short) 10, JA, NOW);
        when(profileRepository.findById(1L)).thenReturn(Optional.of(vn));

        service().markReminderHandled(1L);

        assertThat(vn.getReminderSentOn()).isEqualTo(LocalDate.of(2026, 1, 2));
    }

    @Test
    void updateProfile_setsTheReminder() {
        givenProfile("UTC");

        ProfileResponse response =
                service()
                        .updateProfile(
                                1L,
                                new UpdateProfileRequest(null, null, null, null, null, true, 7));

        assertThat(response.reminderEnabled()).isTrue();
        assertThat(response.reminderHour()).isEqualTo(7);
    }
}
