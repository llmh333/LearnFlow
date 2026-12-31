package com.learnflow.backend.curriculum.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import java.util.Locale;

/** A lesson's passage (D44): a dialogue between speakers, or a reading text. */
public enum PassageKind {
    DIALOGUE,
    /** Heard before its text is shown; with or without speakers (D122). */
    LISTENING,
    READING;

    /** Content YAML writes enum values in lower case. */
    @JsonCreator
    public static PassageKind fromYaml(String value) {
        return valueOf(value.toUpperCase(Locale.ROOT));
    }
}
