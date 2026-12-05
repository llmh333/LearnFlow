package com.learnflow.backend.srs.dto.response;

import java.util.List;

/** The next due cards, oldest due first, and how many are due in total. */
public record DueCardsResponse(long totalDue, List<ReviewCardResponse> cards) {}
