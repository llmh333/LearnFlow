package com.learnflow.backend.practice;

import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.learning.LearningService;
import com.learnflow.backend.learning.SkillService;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import com.learnflow.backend.practice.engine.PracticePicker;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Practice sessions of one skill (D52), built from what done lessons teach. Reads curriculum and
 * learning through their Services and stores nothing; attempts go through learning.
 */
@Service
@Transactional(readOnly = true)
public class PracticeService {

    private final LearningService learningService;
    private final CurriculumService curriculumService;
    private final SkillService skillService;

    public PracticeService(
            LearningService learningService,
            CurriculumService curriculumService,
            SkillService skillService) {
        this.learningService = learningService;
        this.curriculumService = curriculumService;
        this.skillService = skillService;
    }

    // shortcut: loads every done lesson's content per request; fine for N5–N4 (≈100 lessons),
    // cache lesson content when the course tree grows.
    public PracticeResponse session(Long userId, Skill skill) {
        Map<Long, SentenceItemResponse> sentences = new LinkedHashMap<>();
        for (String key : learningService.doneLessonKeys(userId)) {
            LessonContentResponse lesson = curriculumService.getLessonContent(key);
            lesson.sentences().forEach(s -> sentences.putIfAbsent(s.id(), s));
            for (GrammarItemResponse g : lesson.grammar()) {
                g.examples().forEach(s -> sentences.putIfAbsent(s.id(), s));
            }
            PassageResponse passage = lesson.passage();
            if (passage != null) {
                passage.lines()
                        .forEach(l -> sentences.putIfAbsent(l.sentence().id(), l.sentence()));
            }
        }
        List<Long> ids = List.copyOf(sentences.keySet());
        List<Long> picked =
                PracticePicker.pick(
                        ids,
                        skillService.sentenceTotals(userId, skill, ids),
                        PracticePicker.SESSION_SIZE);
        return new PracticeResponse(skill, picked.stream().map(sentences::get).toList());
    }
}
