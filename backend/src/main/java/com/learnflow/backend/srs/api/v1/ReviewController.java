package com.learnflow.backend.srs.api.v1;

import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.srs.SrsService;
import com.learnflow.backend.srs.dto.request.ReviewRequest;
import com.learnflow.backend.srs.dto.response.AddWordResponse;
import com.learnflow.backend.srs.dto.response.DueCardsResponse;
import com.learnflow.backend.srs.dto.response.ReviewResultResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Reviews.BASE)
public class ReviewController {

    private final SrsService srsService;

    public ReviewController(SrsService srsService) {
        this.srsService = srsService;
    }

    @GetMapping(ApiPaths.V1.Reviews.DUE)
    public DueCardsResponse due(
            @AuthenticationPrincipal Long userId, @RequestParam(defaultValue = "20") int limit) {
        return srsService.due(userId, limit);
    }

    @PostMapping(ApiPaths.V1.Reviews.CARD)
    public ReviewResultResponse review(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long cardId,
            @Valid @RequestBody ReviewRequest request) {
        return srsService.review(userId, cardId, request);
    }

    /**
     * Adds a dictionary word to the user's reviews: 201 when a card was created, 200 if it had one.
     */
    @PostMapping(ApiPaths.V1.Reviews.WORD)
    public ResponseEntity<AddWordResponse> addWord(
            @AuthenticationPrincipal Long userId, @PathVariable Long wordId) {
        boolean created = srsService.addWord(userId, wordId);
        return ResponseEntity.status(created ? HttpStatus.CREATED : HttpStatus.OK)
                .body(new AddWordResponse(wordId, created));
    }
}
