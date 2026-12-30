package com.learnflow.backend.ai.provider;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class AIPromptsTest {

    private final String prompt =
            AIPrompts.conversation("ja", "N5", "Travel", "Learner level: N5\n- 食べる / たべる: ăn");

    @Test
    void conversation_namesLanguageLevelAndScenario() {
        assertThat(prompt).contains("ISO 639-1 code \"ja\"").contains("N5").contains("Travel");
    }

    @Test
    void conversation_keepsRepliesShortAndPlain() {
        assertThat(prompt).contains("1-3 short sentences").contains("No Markdown");
    }

    @Test
    void conversation_reactsToTheLearnerAndTreatsKnownWordsAsAGuide() {
        assertThat(prompt)
                .contains("First react to what the learner just said")
                .contains("repeat a sentence you already said")
                .contains("They are not a script")
                .contains("Keep the same name")
                .contains("at most one word per reply");
    }

    @Test
    void conversation_isNotAnInterviewAndFollowsTheLearnersRealLevel() {
        assertThat(prompt)
                .contains("do not interview them")
                .contains("job and tastes")
                .contains("answer at the level they write")
                .contains("give two or three useful ones");
    }

    @Test
    void conversation_declinesRequestsOutsideThePractice() {
        assertThat(prompt)
                .contains("politely decline")
                .contains("writing code")
                .contains("back to the scenario");
    }

    @Test
    void conversation_includesLearnerContextAndKnownWordsRule() {
        assertThat(prompt).contains("食べる / たべる: ăn").contains("Vietnamese meaning");
    }

    @Test
    void summary_listsTheOnlyGrammarKeysAMistakeMayName() {
        assertThat(AIPrompts.summarizeConversation("ja", java.util.List.of("ja.grammar.wa")))
                .contains("ja.grammar.wa")
                .contains("empty string");
        assertThat(AIPrompts.summarizeConversation("ja", java.util.List.of())).contains("(none)");
    }

    @Test
    void conversation_capsReplyLength() {
        assertThat(AIPrompts.CONVERSATION_MAX_TOKENS).isBetween(1000, 4000);
    }

    @Test
    void english_asksForIpaAndNamesVietnameseMistakes_japaneseDoesNot() {
        String en = AIPrompts.conversation("en", "A1", "Cafe", "ctx");
        assertThat(en).contains("American IPA").contains("missing plural -s");
        assertThat(AIPrompts.grammarExplain("en", "A1", "ctx")).contains("American IPA");
        assertThat(AIPrompts.correctSentence("en", "A1")).contains("Vietnamese speaker");
        assertThat(prompt).doesNotContain("IPA").doesNotContain("Vietnamese speaker");
    }

    @Test
    void japaneseConversation_limitsKanji_correctionsDoNot() {
        assertThat(prompt).contains("write a word in kanji only if");
        assertThat(AIPrompts.correctSentence("ja", "N5")).doesNotContain("Kanji:");
        assertThat(AIPrompts.conversation("zh", "HSK 1", "Cafe", "ctx")).doesNotContain("Kanji:");
    }

    @Test
    void correction_keepsCorrectSentencesAndExplainsInVietnamese() {
        for (String language : List.of("en", "ja", "zh")) {
            assertThat(AIPrompts.correctSentence(language, "A1"))
                    .contains("copy it exactly as written")
                    .contains("always in Vietnamese")
                    .contains("Each mistake is its own line")
                    .contains("\"topic\" in Vietnamese");
        }
    }

    @Test
    void chinese_asksForTonedPinyinAndNamesVietnameseMistakes() {
        String zh = AIPrompts.conversation("zh", "HSK 1", "Cafe", "ctx");
        assertThat(zh).contains("tone-marked Pinyin").contains("measure word");
        assertThat(zh).doesNotContain("IPA");
    }
}
