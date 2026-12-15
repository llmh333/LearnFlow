package com.learnflow.backend.mistake.api.v1;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.common.web.PageResponse;
import com.learnflow.backend.mistake.MistakeService;
import com.learnflow.backend.mistake.dto.response.DueMistakesResponse;
import com.learnflow.backend.mistake.dto.response.MistakeResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Mistakes.BASE)
public class MistakeController {

    private static final int DEFAULT_DUE_LIMIT = 10;

    private final MistakeService mistakeService;

    public MistakeController(MistakeService mistakeService) {
        this.mistakeService = mistakeService;
    }

    /** {@code /api/v1/mistakes?status=open&page=0&size=20}: the mistake book (D60). */
    @GetMapping
    public PageResponse<MistakeResponse> list(
            @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "open") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        boolean resolved =
                switch (status) {
                    case "open" -> false;
                    case "resolved" -> true;
                    default ->
                            throw new BadRequestException(
                                    "status", "Status must be open or resolved");
                };
        return mistakeService.list(userId, resolved, page, size);
    }

    /** {@code /api/v1/mistakes/due?limit=10}: mistakes to fix in today's review (D62). */
    @GetMapping(ApiPaths.V1.Mistakes.DUE)
    public DueMistakesResponse due(
            @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "" + DEFAULT_DUE_LIMIT) int limit) {
        return mistakeService.due(userId, limit);
    }
}
