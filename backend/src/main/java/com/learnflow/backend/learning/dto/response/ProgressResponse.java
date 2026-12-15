package com.learnflow.backend.learning.dto.response;

import com.learnflow.backend.learning.domain.Mastery;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.srs.domain.CardTarget;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** The learner's progress screen (§4.9). */
public record ProgressResponse(
        StreakResponse streak,
        int goalMinutes,
        /** The last 7 local days, oldest first, today last. */
        List<DayResponse> lastWeek,
        List<CourseSummaryResponse> courses,
        /** Cards per kind (kana, words, kanji) by how well they are known. */
        List<ItemCountResponse> items,
        /** Can-do statements of every finished unit, in course order. */
        List<CanDoResponse> canDo,
        /** Average exercise score per skill over the last 30 days (D54), speaking first. */
        List<SkillScoreResponse> skills,
        /** Review accuracy over the last 30 days (D54), apart from the skill scores. */
        MemoryResponse memory) {

    public record DayResponse(LocalDate date, int minutes, boolean studied) {}

    public record CourseSummaryResponse(
            String key, String title, int lessonsDone, int lessonsTotal) {}

    public record ItemCountResponse(CardTarget target, Map<Mastery, Integer> byMastery) {}

    /** {@code score} 0–100 is null when nothing of that skill was scored in the period. */
    public record SkillScoreResponse(Skill skill, Integer score, long count) {}

    /** {@code rate} 0–100 is null when no review was answered in the period. */
    public record MemoryResponse(long correct, long answers, Integer rate) {}

    public record CanDoResponse(
            String courseTitle, String unitKey, String unitTitle, List<String> statements) {}
}
