package com.learnflow.backend.ai.provider;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AIPromptsTest {

    private final String prompt = AIPrompts.conversation("ja", "N5", "Travel");

    @Test
    void conversation_namesLanguageLevelAndScenario() {
        assertThat(prompt).contains("ISO 639-1 code \"ja\"").contains("N5").contains("Travel");
    }

    @Test
    void conversation_keepsRepliesShortAndPlain() {
        assertThat(prompt).contains("1-3 short sentences").contains("No Markdown");
    }

    @Test
    void conversation_declinesRequestsOutsideThePractice() {
        assertThat(prompt)
                .contains("politely decline")
                .contains("writing code")
                .contains("steer back to the scenario");
    }

    @Test
    void conversation_capsReplyLength() {
        assertThat(AIPrompts.CONVERSATION_MAX_TOKENS).isBetween(150, 400);
    }
}
