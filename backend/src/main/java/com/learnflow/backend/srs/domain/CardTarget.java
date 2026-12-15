package com.learnflow.backend.srs.domain;

/** What kind of content a card points at; each kind is one FK column of {@code srs_card}. */
public enum CardTarget {
    KANA,
    WORD,
    HAN_CHARACTER,
    GRAMMAR_POINT
}
