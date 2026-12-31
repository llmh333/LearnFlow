package com.learnflow.backend.srs.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.learnflow.backend.curriculum.engine.ContentBundle;
import com.learnflow.backend.curriculum.engine.ContentBundle.ContentFile;
import com.learnflow.backend.curriculum.engine.ContentDocument.GrammarDef;
import com.learnflow.backend.curriculum.engine.ContentDocument.SentenceDef;
import com.learnflow.backend.curriculum.engine.LanguageRules;
import com.learnflow.backend.srs.engine.GrammarCloze.Cloze;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

/**
 * Every grammar point of the shipped content can be asked (D63): each example either has a cloze
 * whose parts rebuild the sentence, with four distinct options holding the answer, or is rebuilt.
 * Writes every cloze to {@code target/grammar-clozes.txt}, for the content review.
 */
class GrammarClozeContentTest {

    private static ContentBundle shipped() throws IOException {
        List<ContentFile> files = new ArrayList<>();
        for (Resource r :
                new PathMatchingResourcePatternResolver()
                        .getResources("classpath*:content/**/*.yaml")) {
            files.add(
                    new ContentFile(
                            r.getDescription(), r.getContentAsString(StandardCharsets.UTF_8)));
        }
        return ContentBundle.load(files, true);
    }

    /**
     * Sounds, not sentences: asked by ear (tones and look-alike words), where a cloze would only
     * ask for the spelling.
     */
    private static final Set<String> HEARD = Set.of("zh.grammar.four-tones", "zh.grammar.initials");

    /**
     * D122: a pattern with nothing to hide by itself has a written cloze of one of its examples.
     */
    @Test
    void everyGrammarPoint_canBeAskedWithoutRebuildingASentence() throws IOException {
        ContentBundle bundle = shipped();
        Map<String, String> texts =
                bundle.sentences().stream()
                        .collect(Collectors.toMap(SentenceDef::key, SentenceDef::text));
        List<String> broken = new ArrayList<>();
        List<String> silent = new ArrayList<>();
        for (GrammarDef g : bundle.grammar()) {
            List<String> examples = g.examples().stream().map(texts::get).toList();
            List<String> clozes = ContentBundle.orEmpty(g.clozes());
            for (String written : clozes) {
                Cloze c = GrammarCloze.parse(written);
                if (c == null || !examples.contains(c.before() + c.answer() + c.after())) {
                    broken.add(g.key() + ": " + written);
                }
            }
            LanguageRules rules = LanguageRules.forCode(g.key().split("\\.")[0]).orElseThrow();
            boolean asked =
                    !clozes.isEmpty()
                            || HEARD.contains(g.key())
                            || examples.stream()
                                    .anyMatch(text ->
                                            GrammarCloze.of(
                                                            g.pattern(),
                                                            text,
                                                            rules.grammarClozeClasses(),
                                                            rules.grammarClozeExclusions(),
                                                            rules.separatesWords(),
                                                            0,
                                                            new Random(0))
                                                    != null);
            if (!asked) {
                silent.add(g.key());
            }
        }
        assertThat(broken).as("not an example, or not three different options").isEmpty();
        assertThat(silent).as("grammar points without a question").isEmpty();
    }

    @Test
    void everyGrammarPoint_hasAQuestionForEveryExample() throws IOException {
        ContentBundle bundle = shipped();
        Map<String, SentenceDef> sentences =
                bundle.sentences().stream()
                        .collect(Collectors.toMap(SentenceDef::key, Function.identity()));
        assertThat(bundle.grammar()).isNotEmpty();
        Set<String> report = new LinkedHashSet<>();
        for (GrammarDef g : bundle.grammar()) {
            // The language is the first segment of the key (ja.grammar.…, en.grammar.…).
            LanguageRules rules = LanguageRules.forCode(g.key().split("\\.")[0]).orElseThrow();
            boolean wholeWords = rules.separatesWords();
            assertThat(g.examples()).as(g.key() + " examples").isNotEmpty();
            assertThat(GrammarCloze.fixedParts(g.pattern(), wholeWords))
                    .as(g.key() + " parts")
                    .isNotEmpty();
            for (String key : g.examples()) {
                String text = sentences.get(key).text();
                for (int variant = 0; variant < 3; variant++) {
                    Cloze c =
                            GrammarCloze.of(
                                    g.pattern(),
                                    text,
                                    rules.grammarClozeClasses(),
                                    rules.grammarClozeExclusions(),
                                    wholeWords,
                                    variant,
                                    new Random(variant));
                    if (c == null) {
                        report.add(g.pattern() + " | " + text + " | (rebuild only)");
                        break;
                    }
                    assertThat(c.before() + c.answer() + c.after()).isEqualTo(text);
                    assertThat(c.options())
                            .as(text)
                            .hasSize(ChoiceBuilder.OPTION_COUNT)
                            .doesNotHaveDuplicates()
                            .contains(c.answer());
                    report.add(
                            "%s | %s | %s＿＿%s | answer %s | options %s"
                                    .formatted(
                                            g.pattern(),
                                            sentences.get(key).translationVi(),
                                            c.before(),
                                            c.after(),
                                            c.answer(),
                                            c.options().stream().sorted().toList()));
                }
            }
        }
        assertThat(report).anyMatch(line -> line.contains("answer"));
        assertThat(bundle.grammar()).anyMatch(g -> g.key().startsWith("en."));
        Files.createDirectories(Path.of("target"));
        Files.write(Path.of("target", "grammar-clozes.txt"), report, StandardCharsets.UTF_8);
    }
}
