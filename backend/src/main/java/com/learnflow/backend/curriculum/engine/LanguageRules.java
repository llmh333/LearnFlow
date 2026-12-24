package com.learnflow.backend.curriculum.engine;

import com.learnflow.backend.curriculum.domain.ReadingKind;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * What differs per target language when validating content (D18). Adding a language means adding
 * one implementation here plus its rows in {@code language} and {@code proficiency_level}; the
 * tables, importer and API stay the same.
 */
public interface LanguageRules {

    /** Every language content can be written in, by code. */
    Map<String, LanguageRules> ALL =
            Map.of("ja", new JapaneseRules(), "en", new EnglishRules(), "zh", new ChineseRules());

    static Optional<LanguageRules> forCode(String code) {
        return Optional.ofNullable(code == null ? null : ALL.get(code));
    }

    String code();

    /** Level codes, easiest first; must match the language's {@code proficiency_level} rows. */
    List<String> levels();

    /** Whether a word's reading is written correctly, e.g. kana only for Japanese. */
    boolean isValidReading(String reading);

    /** For error messages, e.g. "kana only". */
    String readingRule();

    /** Reading kinds a han character may have in this language, e.g. ON/KUN for Japanese. */
    Set<ReadingKind> characterReadingKinds();

    /**
     * Problems with a sentence's ruby annotation (furigana for Japanese, D45); empty when it
     * matches the sentence's text and reading.
     */
    List<String> checkFurigana(String furigana, String text, String reading);

    /** Whether kana items may be written in this language (Japanese only). */
    boolean usesKana();

    /**
     * Whether words are separated by spaces (D74, D75): tap-to-look-up then takes the whole word
     * under the tap, and a grammar cloze only hides whole words.
     */
    boolean separatesWords();

    /** Which kind of question a learned word is asked with in review (D73). */
    WordQuestions wordQuestions();

    /**
     * Regular inflected spellings of a word, lower case, without the word itself (D71): plurals,
     * verb endings. Empty for languages whose words are not looked up by form.
     */
    List<String> inflections(String written, List<String> partOfSpeech);

    /**
     * Word classes a grammar cloze draws its wrong options from (D63): a hidden part is offered
     * only words of its own class (a particle against particles), so no option is ruled out by its
     * kind alone.
     */
    List<List<String>> grammarClozeClasses();

    /**
     * Options never offered against an answer because they are often right too and the translation
     * cannot tell them apart (Japanese: が for は).
     */
    Map<String, Set<String>> grammarClozeExclusions();
}
