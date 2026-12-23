package com.learnflow.backend.reminder;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Runs {@link ReminderService} at the top of every hour; off unless {@code app.reminder.enabled}.
 */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "app.reminder.enabled", havingValue = "true")
public class ReminderScheduler {

    private final ReminderService reminderService;

    public ReminderScheduler(ReminderService reminderService) {
        this.reminderService = reminderService;
    }

    @Scheduled(cron = "0 0 * * * *")
    void run() {
        reminderService.sendDue();
    }
}
