package com.learnflow.backend.exam;

import com.learnflow.backend.account.AccountService;
import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.error.ForbiddenException;
import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.exam.domain.ExamAttempt;
import com.learnflow.backend.exam.dto.request.ExamAttemptRequest;
import com.learnflow.backend.exam.dto.response.ExamAttemptResponse;
import com.learnflow.backend.exam.dto.response.ExamResponse;
import com.learnflow.backend.exam.dto.response.ExamSummaryResponse;
import com.learnflow.backend.exam.engine.ExamPaper;
import com.learnflow.backend.exam.engine.ExamPaper.Score;
import com.learnflow.backend.exam.engine.ExamPaper.Section;
import com.learnflow.backend.learning.LearningService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Mock exams (D127): the papers, and what each learner got. */
@Service
@Transactional(readOnly = true)
public class ExamService {

    private final ExamCatalog catalog;
    private final ExamAttemptRepository attemptRepository;
    private final LearningService learningService;
    private final CurriculumService curriculumService;
    private final AccountService accountService;
    private final Clock clock;

    public ExamService(
            ExamCatalog catalog,
            ExamAttemptRepository attemptRepository,
            LearningService learningService,
            CurriculumService curriculumService,
            AccountService accountService,
            Clock clock) {
        this.catalog = catalog;
        this.attemptRepository = attemptRepository;
        this.learningService = learningService;
        this.curriculumService = curriculumService;
        this.accountService = accountService;
        this.clock = clock;
    }

    /** The exams of the language being studied. */
    public List<ExamSummaryResponse> list(Long userId) {
        String language = accountService.studyLanguage(userId);
        return catalog.all().stream()
                .filter(p -> curriculumService.languageOfKey(p.course()).equals(language))
                .map(p ->
                        new ExamSummaryResponse(
                                p.key(),
                                p.title(),
                                p.sections().stream().mapToInt(Section::minutes).sum(),
                                p.questions().size(),
                                learningService.needsPro(userId, p.course()),
                                attempts(userId, p).stream().findFirst().orElse(null)))
                .toList();
    }

    /** One exam; 404 for an unknown key, 403 when it needs Pro. */
    public ExamResponse get(Long userId, String key) {
        ExamPaper paper = find(key);
        if (learningService.needsPro(userId, paper.course())) {
            throw new ForbiddenException("Part of the Pro plan: " + key);
        }
        return new ExamResponse(paper, attempts(userId, paper));
    }

    /**
     * Scores and keeps a finished exam, and counts its time as practice. The plan is not checked
     * here: it may end during the exam, and the answer holds nothing of the paper.
     */
    @Transactional
    public ExamAttemptResponse submit(Long userId, String key, ExamAttemptRequest request) {
        ExamPaper paper = find(key);
        Score score;
        try {
            score = paper.score(request.answers(), request.listening());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("answers", "Answers do not fit this exam");
        }
        ExamAttempt attempt =
                attemptRepository.save(
                        new ExamAttempt(
                                userId,
                                key,
                                request.answers(),
                                score.language(),
                                score.listening(),
                                request.durationSeconds(),
                                Instant.now(clock)));
        learningService.recordPractice(userId, request.durationSeconds());
        return ExamAttemptResponse.from(attempt, paper);
    }

    private ExamPaper find(String key) {
        ExamPaper paper = catalog.find(key);
        if (paper == null) {
            throw new NotFoundException("Exam not found: " + key);
        }
        return paper;
    }

    private List<ExamAttemptResponse> attempts(Long userId, ExamPaper paper) {
        return attemptRepository
                .findTop10ByUserIdAndExamKeyOrderByFinishedAtDesc(userId, paper.key())
                .stream()
                .map(a -> ExamAttemptResponse.from(a, paper))
                .toList();
    }
}
