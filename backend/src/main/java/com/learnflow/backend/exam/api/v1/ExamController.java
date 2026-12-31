package com.learnflow.backend.exam.api.v1;

import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.exam.ExamService;
import com.learnflow.backend.exam.dto.request.ExamAttemptRequest;
import com.learnflow.backend.exam.dto.response.ExamAttemptResponse;
import com.learnflow.backend.exam.dto.response.ExamResponse;
import com.learnflow.backend.exam.dto.response.ExamSummaryResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Exams.BASE)
public class ExamController {

    private final ExamService examService;

    public ExamController(ExamService examService) {
        this.examService = examService;
    }

    /** {@code /api/v1/exams}: mock exams of the language being studied (D127). */
    @GetMapping
    public List<ExamSummaryResponse> list(@AuthenticationPrincipal Long userId) {
        return examService.list(userId);
    }

    @GetMapping(ApiPaths.V1.Exams.EXAM)
    public ExamResponse get(@AuthenticationPrincipal Long userId, @PathVariable String examKey) {
        return examService.get(userId, examKey);
    }

    @PostMapping(ApiPaths.V1.Exams.ATTEMPTS)
    public ExamAttemptResponse submit(
            @AuthenticationPrincipal Long userId,
            @PathVariable String examKey,
            @Valid @RequestBody ExamAttemptRequest request) {
        return examService.submit(userId, examKey, request);
    }
}
