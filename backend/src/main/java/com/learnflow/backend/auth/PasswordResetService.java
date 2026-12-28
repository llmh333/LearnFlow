package com.learnflow.backend.auth;

import com.learnflow.backend.auth.domain.EmailCode;
import com.learnflow.backend.auth.domain.EmailCodePurpose;
import com.learnflow.backend.auth.domain.User;
import com.learnflow.backend.auth.dto.request.ForgotPasswordRequest;
import com.learnflow.backend.auth.dto.request.ResetPasswordRequest;
import com.learnflow.backend.auth.dto.request.VerifyResetCodeRequest;
import com.learnflow.backend.common.error.BadRequestException;
import java.time.Clock;
import java.time.Instant;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Forgot password: email a 6-digit code, check it, then set a new password. Every answer is the
 * same whether or not the email has an account, so the endpoints cannot be used to find accounts.
 */
@Service
@Transactional
public class PasswordResetService {

    private final UserRepository userRepository;
    private final EmailCodes codes;
    private final RefreshTokenService refreshTokenService;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public PasswordResetService(
            UserRepository userRepository,
            EmailCodes codes,
            RefreshTokenService refreshTokenService,
            PasswordEncoder passwordEncoder,
            Clock clock) {
        this.userRepository = userRepository;
        this.codes = codes;
        this.refreshTokenService = refreshTokenService;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    /** Emails a new code; silently does nothing for an unknown email. */
    public void requestCode(ForgotPasswordRequest request) {
        userRepository
                .findByEmail(AuthService.normalizeEmail(request.email()))
                .ifPresent(user -> codes.send(user, EmailCodePurpose.PASSWORD_RESET));
    }

    /** Checks the code without using it up, so the client can move on to the new-password step. */
    @Transactional(noRollbackFor = BadRequestException.class)
    public void verifyCode(VerifyResetCodeRequest request) {
        checkCode(request.email(), request.code());
    }

    /** Sets the new password, uses up the code and signs out every device. */
    @Transactional(noRollbackFor = BadRequestException.class)
    public void resetPassword(ResetPasswordRequest request) {
        // Password rules first, so a weak password does not cost a code attempt.
        AuthService.checkNewPassword(
                "newPassword",
                request.newPassword(),
                "confirmNewPassword",
                request.confirmNewPassword());
        EmailCode code = checkCode(request.email(), request.code());
        User user = code.getUser();
        Instant now = Instant.now(clock);
        user.changePasswordHash(passwordEncoder.encode(request.newPassword()));
        // Reading the code took access to the mailbox, which is all verification asks for.
        user.verifyEmail(now);
        code.consume(now);
        refreshTokenService.revokeAll(user.getId());
    }

    private EmailCode checkCode(String email, String rawCode) {
        User user =
                userRepository
                        .findByEmail(AuthService.normalizeEmail(email))
                        .orElseThrow(EmailCodes::invalidCode);
        return codes.check(user.getId(), EmailCodePurpose.PASSWORD_RESET, rawCode);
    }
}
