package com.learnflow.backend.reminder;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.auth.AuthService;
import com.learnflow.backend.learning.ProgressService;
import com.learnflow.backend.learning.dto.response.TodayResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * The daily study reminder (R7): an opt-in email at the learner's chosen local hour, only when they
 * have not studied yet today. At most one a day: the day is marked handled before sending, so a
 * failed send is not retried (shortcut: a lost reminder costs nothing, a double one annoys).
 */
@Service
public class ReminderService {

    private static final Logger log = LoggerFactory.getLogger(ReminderService.class);

    private final AccountService accountService;
    private final AuthService authService;
    private final ProgressService progressService;
    private final ReminderMailer mailer;

    public ReminderService(
            AccountService accountService,
            AuthService authService,
            ProgressService progressService,
            ReminderMailer mailer) {
        this.accountService = accountService;
        this.authService = authService;
        this.progressService = progressService;
        this.mailer = mailer;
    }

    /** Handles every reminder due this hour; returns how many emails were sent. */
    public int sendDue() {
        int sent = 0;
        for (Long userId : accountService.remindersDue()) {
            try {
                accountService.markReminderHandled(userId);
                TodayResponse today = progressService.today(userId);
                if (today.minutesToday() > 0 || today.allDone()) {
                    continue;
                }
                AuthService.Contact contact = authService.contact(userId);
                mailer.send(contact.email(), subject(today), body(contact.displayName(), today));
                sent++;
            } catch (RuntimeException e) {
                log.error("Reminder failed for user {}", userId, e);
            }
        }
        return sent;
    }

    static String subject(TodayResponse today) {
        int streak = today.streak().current();
        return streak > 0
                ? "LearnFlow - Giữ chuỗi " + streak + " ngày của bạn nhé!"
                : "LearnFlow - Hôm nay bạn học một chút nhé?";
    }

    static String body(String displayName, TodayResponse today) {
        int streak = today.streak().current();
        StringBuilder text = new StringBuilder("Xin chào " + displayName + ",\n\n");
        text.append("Hôm nay bạn chưa học. ");
        text.append(
                streak > 0
                        ? "Chuỗi "
                                + streak
                                + " ngày đang chờ bạn, chỉ cần học "
                                + today.goalMinutes()
                                + " phút là giữ được."
                        : "Chỉ cần "
                                + today.goalMinutes()
                                + " phút để bắt đầu một chuỗi ngày mới.");
        text.append("\n\nMở LearnFlow và bấm vào bài Hôm nay để học tiếp.");
        text.append("\n\nBạn có thể tắt email nhắc học trong phần Learning settings.");
        return text.toString();
    }
}
