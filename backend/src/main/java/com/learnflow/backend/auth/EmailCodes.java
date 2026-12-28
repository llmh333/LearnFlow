package com.learnflow.backend.auth;

import com.learnflow.backend.auth.domain.EmailCode;
import com.learnflow.backend.auth.domain.EmailCodePurpose;
import com.learnflow.backend.auth.domain.User;
import com.learnflow.backend.common.error.BadRequestException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import org.springframework.stereotype.Component;

/**
 * Emailed 6-digit codes: issuing one and checking it. Each purpose has its own live code and
 * limits. Not transactional itself: it runs inside the calling service's transaction, which must
 * keep the failed attempt when a check fails ({@code noRollbackFor = BadRequestException.class}).
 */
@Component
class EmailCodes {

    static final Duration CODE_TTL = Duration.ofMinutes(10);
    static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);
    static final int MAX_CODES_PER_HOUR = 5;
    static final int MAX_ATTEMPTS = 5;

    static final String INVALID_CODE = "Invalid or expired code";

    private final EmailCodeRepository repository;
    private final EmailCodeMailer mailer;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();

    EmailCodes(EmailCodeRepository repository, EmailCodeMailer mailer, Clock clock) {
        this.repository = repository;
        this.mailer = mailer;
        this.clock = clock;
    }

    /**
     * Emails a new code and voids the older ones. Silently does nothing within the resend cooldown
     * or past the hourly cap: for a password reset, an error would reveal that the account exists.
     */
    void send(User user, EmailCodePurpose purpose) {
        Instant now = Instant.now(clock);
        boolean coolingDown =
                repository
                        .findFirstByUser_IdAndPurposeOrderByCreatedAtDesc(user.getId(), purpose)
                        .filter(last -> last.getCreatedAt().isAfter(now.minus(RESEND_COOLDOWN)))
                        .isPresent();
        if (coolingDown
                || repository.countByUser_IdAndPurposeAndCreatedAtAfter(
                                user.getId(), purpose, now.minus(Duration.ofHours(1)))
                        >= MAX_CODES_PER_HOUR) {
            return;
        }
        repository.deleteOlderThan(user.getId(), now.minus(Duration.ofDays(1)));
        repository.consumeAllForUser(user.getId(), purpose, now);
        String code = "%06d".formatted(secureRandom.nextInt(1_000_000));
        repository.save(new EmailCode(user, purpose, hash(code), now, now.plus(CODE_TTL)));
        mailer.sendAfterCommit(purpose, user.getEmail(), user.getDisplayName(), code, CODE_TTL);
    }

    /** The live code if it matches; otherwise counts the attempt and fails with one message. */
    EmailCode check(Long userId, EmailCodePurpose purpose, String rawCode) {
        Instant now = Instant.now(clock);
        EmailCode code =
                repository
                        .findFirstByUser_IdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(
                                userId, purpose)
                        .filter(c -> c.getExpiresAt().isAfter(now))
                        .filter(c -> c.getAttempts() < MAX_ATTEMPTS)
                        .orElseThrow(EmailCodes::invalidCode);
        if (!MessageDigest.isEqual(
                code.getCodeHash().getBytes(StandardCharsets.UTF_8),
                hash(rawCode).getBytes(StandardCharsets.UTF_8))) {
            code.recordFailedAttempt();
            throw invalidCode();
        }
        return code;
    }

    static BadRequestException invalidCode() {
        return new BadRequestException("code", INVALID_CODE);
    }

    // shortcut: plain SHA-256 of a 6-digit code is brute-forceable from a DB dump; the code lives
    // 10 minutes, so that is accepted. Switch to HMAC with a server secret if codes live longer.
    static String hash(String code) {
        try {
            byte[] digest =
                    MessageDigest.getInstance("SHA-256")
                            .digest(code.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }
}
