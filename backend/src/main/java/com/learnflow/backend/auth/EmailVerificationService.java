package com.learnflow.backend.auth;

import com.learnflow.backend.auth.domain.EmailCodePurpose;
import com.learnflow.backend.auth.domain.User;
import com.learnflow.backend.auth.dto.response.UserResponse;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.NotFoundException;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lets a signed-in learner prove their email is theirs. Studying never waits for it: it protects
 * the account (a mistyped address cannot receive a password reset) and comes before paying.
 */
@Service
public class EmailVerificationService {

    private final UserRepository userRepository;
    private final EmailCodes codes;
    private final Clock clock;

    public EmailVerificationService(UserRepository userRepository, EmailCodes codes, Clock clock) {
        this.userRepository = userRepository;
        this.codes = codes;
        this.clock = clock;
    }

    @Transactional
    public void requestCode(Long userId) {
        User user = find(userId);
        if (user.getEmailVerifiedAt() == null) {
            codes.send(user, EmailCodePurpose.VERIFY_EMAIL);
        }
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public UserResponse confirm(Long userId, String code) {
        User user = find(userId);
        if (user.getEmailVerifiedAt() == null) {
            Instant now = Instant.now(clock);
            codes.check(userId, EmailCodePurpose.VERIFY_EMAIL, code).consume(now);
            user.verifyEmail(now);
        }
        return UserResponse.from(user);
    }

    private User find(Long userId) {
        return userRepository
                .findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found: " + userId));
    }
}
