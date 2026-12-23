package com.learnflow.backend.reminder;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Sends the study reminder. Without {@code spring.mail.host} (local dev, tests) the mail is logged
 * instead; prod requires SMTP_HOST.
 */
@Component
public class ReminderMailer {

    private static final Logger log = LoggerFactory.getLogger(ReminderMailer.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String from;

    public ReminderMailer(
            ObjectProvider<JavaMailSender> mailSender,
            @Value("${app.mail.from:LearnFlow <no-reply@learnflow.local>}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    public void send(String to, String subject, String text) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.warn("No SMTP configured (spring.mail.host); reminder for {}: {}", to, subject);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        try {
            sender.send(message);
        } catch (RuntimeException e) {
            log.error("Failed to send reminder email to {}", to, e);
        }
    }
}
