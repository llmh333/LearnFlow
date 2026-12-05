package com.learnflow.backend.srs.dto.response;

import com.learnflow.backend.srs.domain.CardState;
import java.time.Instant;

/** Schedule of the user's card for one content item, for progress views. */
public record CardStatusResponse(
        Long targetId, CardState state, double intervalDays, Instant dueAt) {}
