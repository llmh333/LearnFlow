package com.learnflow.backend.practice.api.v1;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.practice.PracticeService;
import com.learnflow.backend.practice.dto.request.PracticeSessionRequest;
import com.learnflow.backend.practice.dto.response.DialogueResponse;
import com.learnflow.backend.practice.dto.response.PracticeOverviewResponse;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import jakarta.validation.Valid;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Practice.BASE)
public class PracticeController {

    private final PracticeService practiceService;

    public PracticeController(PracticeService practiceService) {
        this.practiceService = practiceService;
    }

    /** {@code /api/v1/practice}: the practice page (D53). */
    @GetMapping
    public PracticeOverviewResponse overview(@AuthenticationPrincipal Long userId) {
        return practiceService.overview(userId);
    }

    /** {@code /api/v1/practice/dialogues}: dialogues of done lessons to role-play (D57). */
    @GetMapping(ApiPaths.V1.Practice.DIALOGUES)
    public List<DialogueResponse> dialogues(@AuthenticationPrincipal Long userId) {
        return practiceService.dialogues(userId);
    }

    /**
     * {@code /api/v1/practice/speaking?size=10&source=unit&unit=ja.n5.u01}: a session (D55). The
     * parameters are read as strings so a bad value answers 400 with {@code errors}, not 401.
     */
    @GetMapping(ApiPaths.V1.Practice.SKILL)
    public PracticeResponse session(
            @AuthenticationPrincipal Long userId,
            @PathVariable String skill,
            @RequestParam(required = false) String size,
            @RequestParam(required = false) String source,
            @RequestParam(required = false) String unit) {
        return practiceService.session(userId, parseSkill(skill), parseSize(size), source, unit);
    }

    /** {@code POST /api/v1/practice/sessions}: records a session's attempts and time (D58). */
    @PostMapping(ApiPaths.V1.Practice.SESSIONS)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void finish(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody PracticeSessionRequest request) {
        practiceService.finish(userId, request);
    }

    private static Skill parseSkill(String skill) {
        try {
            return Skill.valueOf(skill.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(
                    "skill", "Skill must be one of " + Arrays.toString(Skill.values()));
        }
    }

    private static Integer parseSize(String size) {
        if (size == null || size.isBlank()) {
            return null;
        }
        try {
            return Integer.valueOf(size);
        } catch (NumberFormatException e) {
            throw new BadRequestException("size", "Size must be a number");
        }
    }
}
