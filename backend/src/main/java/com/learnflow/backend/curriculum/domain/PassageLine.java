package com.learnflow.backend.curriculum.domain;

import jakarta.persistence.Embeddable;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One line of a passage: an example sentence, and who says it in a dialogue. */
@Embeddable
@Getter
@EqualsAndHashCode
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PassageLine {

    /** Speaker label in a dialogue ("A", "Mai"); null in a reading text. */
    private String speaker;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sentence_id")
    private ExampleSentence sentence;

    public PassageLine(String speaker, ExampleSentence sentence) {
        this.speaker = speaker;
        this.sentence = sentence;
    }
}
