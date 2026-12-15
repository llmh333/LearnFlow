package com.learnflow.backend.mistake.domain;

/** Where a mistake was found (D60, D67). */
public enum MistakeSource {
    /** A sentence or kana scored below 50 in an exercise; scheduled for review. */
    EXERCISE,
    /** Found by the AI in a conversation; kept to read, never scheduled. */
    AI_CONVERSATION
}
