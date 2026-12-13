package com.learnflow.backend.practice.api.v1;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.learning.domain.Skill;
import com.learnflow.backend.practice.PracticeService;
import com.learnflow.backend.practice.dto.response.PracticeResponse;
import java.util.Arrays;
import java.util.Locale;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Practice.BASE)
public class PracticeController {

    private final PracticeService practiceService;

    public PracticeController(PracticeService practiceService) {
        this.practiceService = practiceService;
    }

    /** {@code /api/v1/practice/speaking}: five sentences to practise (D52). */
    @GetMapping(ApiPaths.V1.Practice.SKILL)
    public PracticeResponse session(
            @AuthenticationPrincipal Long userId, @PathVariable String skill) {
        return practiceService.session(userId, parseSkill(skill));
    }

    private static Skill parseSkill(String skill) {
        try {
            return Skill.valueOf(skill.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(
                    "skill", "Skill must be one of " + Arrays.toString(Skill.values()));
        }
    }
}
