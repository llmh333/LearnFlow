package com.learnflow.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.auth.domain.EmailCode;
import com.learnflow.backend.auth.domain.EmailCodePurpose;
import com.learnflow.backend.auth.domain.User;
import com.learnflow.backend.common.error.BadRequestException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/** The code rules, and email verification on top of them. */
class EmailCodesTest {

    private static final Instant NOW = Instant.parse("2026-12-28T13:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final EmailCodePurpose VERIFY = EmailCodePurpose.VERIFY_EMAIL;

    private final EmailCodeRepository repository = mock(EmailCodeRepository.class);
    private final EmailCodeMailer mailer = mock(EmailCodeMailer.class);
    private final UserRepository users = mock(UserRepository.class);
    private final EmailCodes codes = new EmailCodes(repository, mailer, CLOCK);
    private final EmailVerificationService service =
            new EmailVerificationService(users, codes, CLOCK);
    private final User user = new User("lan@example.com", "hash", "Lan", NOW);

    private EmailCode live(String code, Instant createdAt) {
        EmailCode saved =
                new EmailCode(
                        user,
                        VERIFY,
                        EmailCodes.hash(code),
                        createdAt,
                        createdAt.plus(EmailCodes.CODE_TTL));
        when(repository.findFirstByUser_IdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(
                        1L, VERIFY))
                .thenReturn(Optional.of(saved));
        return saved;
    }

    @Test
    void request_emailsACodeAndStoresOnlyItsHash() {
        when(users.findById(1L)).thenReturn(Optional.of(user));

        service.requestCode(1L);

        ArgumentCaptor<EmailCode> saved = ArgumentCaptor.forClass(EmailCode.class);
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(repository).save(saved.capture());
        verify(mailer)
                .sendAfterCommit(
                        eq(VERIFY), eq("lan@example.com"), eq("Lan"), code.capture(), any());
        assertThat(code.getValue()).matches("\\d{6}");
        assertThat(saved.getValue().getCodeHash())
                .isEqualTo(EmailCodes.hash(code.getValue()))
                .doesNotContain(code.getValue());
    }

    @Test
    void request_withinTheCooldown_sendsNothing() {
        when(repository.findFirstByUser_IdAndPurposeOrderByCreatedAtDesc(any(), eq(VERIFY)))
                .thenReturn(
                        Optional.of(new EmailCode(user, VERIFY, "h", NOW.minusSeconds(59), NOW)));

        codes.send(user, VERIFY);

        verify(mailer, never())
                .sendAfterCommit(any(), anyString(), anyString(), anyString(), any());
    }

    @Test
    void request_pastTheHourlyCap_sendsNothing() {
        when(repository.countByUser_IdAndPurposeAndCreatedAtAfter(any(), eq(VERIFY), any()))
                .thenReturn((long) EmailCodes.MAX_CODES_PER_HOUR);

        codes.send(user, VERIFY);

        verify(mailer, never())
                .sendAfterCommit(any(), anyString(), anyString(), anyString(), any());
    }

    @Test
    void confirm_withTheRightCode_verifiesTheEmailAndUsesTheCodeUp() {
        when(users.findById(1L)).thenReturn(Optional.of(user));
        EmailCode code = live("123456", NOW);

        assertThat(service.confirm(1L, "123456").emailVerified()).isTrue();

        assertThat(user.getEmailVerifiedAt()).isEqualTo(NOW);
        assertThat(code.getConsumedAt()).isEqualTo(NOW);
    }

    @Test
    void confirm_withAWrongCode_countsTheAttempt() {
        when(users.findById(1L)).thenReturn(Optional.of(user));
        EmailCode code = live("123456", NOW);

        assertThatThrownBy(() -> service.confirm(1L, "000000"))
                .isInstanceOf(BadRequestException.class);

        assertThat(code.getAttempts()).isEqualTo((short) 1);
        assertThat(user.getEmailVerifiedAt()).isNull();
    }

    @Test
    void check_refusesTheRightCodeAfterTooManyAttemptsOrTooLate() {
        EmailCode locked = live("123456", NOW);
        for (int i = 0; i < EmailCodes.MAX_ATTEMPTS; i++) {
            locked.recordFailedAttempt();
        }
        assertThatThrownBy(() -> codes.check(1L, VERIFY, "123456"))
                .isInstanceOf(BadRequestException.class);

        live("123456", NOW.minus(EmailCodes.CODE_TTL));
        assertThatThrownBy(() -> codes.check(1L, VERIFY, "123456"))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void aVerifiedLearnerGetsNoMoreCodes() {
        user.verifyEmail(NOW);
        when(users.findById(1L)).thenReturn(Optional.of(user));

        service.requestCode(1L);

        verify(mailer, never())
                .sendAfterCommit(any(), anyString(), anyString(), anyString(), any());
    }
}
