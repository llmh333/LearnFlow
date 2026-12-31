package com.learnflow.backend.reminder;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.auth.AuthService;
import com.learnflow.backend.learning.ProgressService;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.push.PushService;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * The daily study reminder (R7), opt-in, at the learner's chosen local hour and only when they have
 * not studied yet today. It goes to their browsers (D105), or by email when no browser took it and
 * they asked for emails: never both. At most one a day: the day is marked handled before sending,
 * so a failed send is not retried (shortcut: a lost reminder costs nothing, a double one annoys).
 *
 * <p>A learner who stopped is not chased every day: from {@value #AWAY_DAYS} days away they get an
 * invitation to a short review on a few set days, then silence until they come back.
 */
@Service
public class ReminderService {

    private static final Logger log = LoggerFactory.getLogger(ReminderService.class);

    static final int AWAY_DAYS = 3;

    private static final Set<Integer> COMEBACK_DAYS = Set.of(AWAY_DAYS, 7, 14, 30);

    private final AccountService accountService;
    private final AuthService authService;
    private final ProgressService progressService;
    private final PushService pushService;
    private final ReminderMailer mailer;

    public ReminderService(
            AccountService accountService,
            AuthService authService,
            ProgressService progressService,
            PushService pushService,
            ReminderMailer mailer) {
        this.accountService = accountService;
        this.authService = authService;
        this.progressService = progressService;
        this.pushService = pushService;
        this.mailer = mailer;
    }

    /** Handles every reminder due this hour; returns how many learners were reminded. */
    public int sendDue() {
        int sent = 0;
        Set<Long> pushUserIds = pushService.subscribedUserIds();
        for (Long userId : accountService.remindersDue(pushUserIds)) {
            try {
                accountService.markReminderHandled(userId);
                if (authService.isLocked(userId)) {
                    continue;
                }
                TodayResponse today = progressService.today(userId);
                if (isWorthSending(today) && send(userId, today, pushUserIds.contains(userId))) {
                    sent++;
                }
            } catch (RuntimeException e) {
                log.error("Reminder failed for user {}", userId, e);
            }
        }
        return sent;
    }

    private static boolean isWorthSending(TodayResponse today) {
        if (today.minutesToday() > 0 || today.allDone()) {
            return false;
        }
        return !ReminderText.isComeback(today) || COMEBACK_DAYS.contains(today.daysAway());
    }

    private boolean send(Long userId, TodayResponse today, boolean hasBrowser) {
        if (hasBrowser && pushService.send(userId, ReminderText.push(today))) {
            return true;
        }
        if (!accountService.wantsReminderEmail(userId)) {
            return false;
        }
        AuthService.Contact contact = authService.contact(userId);
        mailer.send(
                contact.email(),
                ReminderText.subject(today),
                ReminderText.body(contact.displayName(), today));
        return true;
    }
}
