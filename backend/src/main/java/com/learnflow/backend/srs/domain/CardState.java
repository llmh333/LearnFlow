package com.learnflow.backend.srs.domain;

/**
 * Where a card is in its life: never answered, being learned, in long-term review, or relearning.
 */
public enum CardState {
    NEW,
    LEARNING,
    REVIEW,
    RELEARNING
}
