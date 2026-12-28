package com.learnflow.backend.reminder;

import com.learnflow.backend.learning.dto.response.TodayResponse;
import com.learnflow.backend.push.PushMessage;

/** What a reminder says: keep the streak, start one, or come back with a short review. */
final class ReminderText {

    /** Cards of the short review a learner who was away is invited to; see the review page. */
    static final String SHORT_REVIEW = "/review?limit=5";

    private ReminderText() {}

    static boolean isComeback(TodayResponse today) {
        return today.daysAway() != null && today.daysAway() >= ReminderService.AWAY_DAYS;
    }

    static String subject(TodayResponse today) {
        if (isComeback(today)) {
            return "LearnFlow - Quay lại với 5 thẻ ôn nhé?";
        }
        int streak = today.streak().current();
        return streak > 0
                ? "LearnFlow - Giữ chuỗi " + streak + " ngày của bạn nhé!"
                : "LearnFlow - Hôm nay bạn học một chút nhé?";
    }

    static String body(String displayName, TodayResponse today) {
        StringBuilder text = new StringBuilder("Xin chào " + displayName + ",\n\n");
        if (isComeback(today)) {
            text.append("Bạn đã nghỉ ")
                    .append(today.daysAway())
                    .append(" ngày. Không cần học bù: ôn 5 thẻ, khoảng 2 phút, là đủ để nhớ lại.")
                    .append("\n\nMở LearnFlow và bấm Ôn 5 thẻ ở trang Hôm nay.");
        } else {
            int streak = today.streak().current();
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
        }
        text.append("\n\nBạn có thể tắt email nhắc học trong phần Cài đặt học tập.");
        return text.toString();
    }

    static PushMessage push(TodayResponse today) {
        if (isComeback(today)) {
            return new PushMessage(
                    "Quay lại với 5 thẻ ôn nhé?",
                    "Khoảng 2 phút là nhớ lại được. Không cần học bù.",
                    SHORT_REVIEW);
        }
        int streak = today.streak().current();
        return new PushMessage(
                streak > 0
                        ? "Giữ chuỗi " + streak + " ngày của bạn nhé!"
                        : "Hôm nay bạn học một chút nhé?",
                "Bài hôm nay khoảng " + today.goalMinutes() + " phút.",
                "/today");
    }
}
