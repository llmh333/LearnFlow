package com.learnflow.backend.curriculum.engine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.learnflow.backend.curriculum.engine.ContentBundle.ContentFile;
import com.learnflow.backend.curriculum.engine.ContentDocument.PassageDef;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

class ContentBundleTest {

    private static final String SOURCES =
            """
            sources:
              - key: ai
                name: AI
                license: Apache-2.0
            """;

    private static final String COURSE =
            """
            courses:
              - key: c
                language: ja
                level: n5
                title: N5
                position: 1
                status: reviewed
            """;

    private static ContentFile file(String yaml) {
        return new ContentFile("test.yaml", yaml);
    }

    private static String word(String key, String status) {
        return """
          - key: %s
            status: %s
            source: ai
            reading: たべる
            meaningsVi: [ăn]
        """
                .formatted(key, status);
    }

    private static String unit(String status, String lessonStatus, String... itemKeys) {
        return """
        units:
          - key: u
            course: c
            position: 1
            title: U
            status: %s
            lessons:
              - key: l
                title: L
                status: %s
                items: [%s]
        """
                .formatted(status, lessonStatus, String.join(", ", itemKeys));
    }

    @Test
    void mergesFilesAndResolvesReferencesAcrossThem() {
        ContentBundle bundle =
                ContentBundle.load(
                        List.of(
                                file(SOURCES),
                                file(COURSE),
                                file(unit("reviewed", "reviewed", "ja.w")),
                                file("words:\n" + word("ja.w", "reviewed"))),
                        false);

        assertThat(bundle.words()).hasSize(1);
        assertThat(ContentBundle.lessonsOf(bundle.units().getFirst()))
                .singleElement()
                .satisfies(l -> assertThat(l.items()).containsExactly("ja.w"));
    }

    @Test
    void withoutDrafts_dropsDraftEntries() {
        ContentBundle bundle =
                ContentBundle.load(
                        List.of(
                                file(SOURCES),
                                file(COURSE),
                                file(unit("reviewed", "draft", "ja.d")),
                                file(
                                        "words:\n"
                                                + word("ja.w", "reviewed")
                                                + word("ja.d", "draft"))),
                        false);

        assertThat(bundle.words()).extracting(ContentDocument.WordDef::key).containsExactly("ja.w");
        assertThat(ContentBundle.lessonsOf(bundle.units().getFirst())).isEmpty();
    }

    @Test
    void withDrafts_keepsDraftEntries() {
        ContentBundle bundle =
                ContentBundle.load(
                        List.of(
                                file(SOURCES),
                                file(COURSE),
                                file(unit("draft", "draft", "ja.d")),
                                file("words:\n" + word("ja.d", "draft"))),
                        true);

        assertThat(bundle.words()).hasSize(1);
        assertThat(ContentBundle.lessonsOf(bundle.units().getFirst())).hasSize(1);
    }

    @Test
    void reviewedLessonReferencingDraftItem_isAnErrorWithoutDrafts() {
        List<ContentFile> files =
                List.of(
                        file(SOURCES),
                        file(COURSE),
                        file(unit("reviewed", "reviewed", "ja.d")),
                        file("words:\n" + word("ja.d", "draft")));

        assertThatThrownBy(() -> ContentBundle.load(files, false))
                .isInstanceOf(ContentValidationException.class)
                .hasMessageContaining("lesson l: unknown or draft item ja.d");
    }

    @Test
    void unquotedNo_isReadAsTheRomajiString() {
        String kana =
                """
                kana:
                  - key: ja.k
                    character: の
                    script: hiragana
                    romaji: no
                    group: basic
                    row: na
                    position: 25
                    status: draft
                    source: ai
                """;

        ContentBundle bundle = ContentBundle.load(List.of(file(SOURCES), file(kana)), true);

        assertThat(bundle.kana().getFirst().romaji()).isEqualTo("no");
    }

    @Test
    void reportsEveryProblemAtOnce() {
        String bad =
                """
                kana:
                  - key: ja.k
                    character: ア
                    script: hiragana
                    romaji: A
                    group: basic
                    row: a
                    position: 1
                    status: draft
                    source: nowhere
                words:
                  - key: ja.k
                    status: draft
                    source: ai
                    reading: 食べる
                    meaningsVi: []
                    examples: [missing]
                characters:
                  - key: ja.kj
                    character: あ
                    meaningsVi: [x]
                    status: draft
                    source: ai
                """;

        assertThatThrownBy(() -> ContentBundle.load(List.of(file(SOURCES), file(bad)), true))
                .isInstanceOfSatisfying(
                        ContentValidationException.class,
                        e ->
                                assertThat(e.getErrors())
                                        .contains(
                                                "duplicate item key ja.k",
                                                "item ja.k: romaji must be lower-case latin"
                                                        + " letters",
                                                "item ja.k: character must be 1–2 HIRAGANA"
                                                        + " characters",
                                                "item ja.k: reading must be kana only",
                                                "item ja.k: meaningsVi must have at least one"
                                                        + " entry",
                                                "item ja.kj: character must be a single han"
                                                        + " character"));
    }

    @Test
    void danglingReferences_areErrors() {
        String words =
                """
                words:
                  - key: ja.w
                    status: draft
                    source: nowhere
                    reading: たべる
                    meaningsVi: [ăn]
                    examples: [missing]
                """;

        assertThatThrownBy(() -> ContentBundle.load(List.of(file(SOURCES), file(words)), true))
                .isInstanceOfSatisfying(
                        ContentValidationException.class,
                        e ->
                                assertThat(e.getErrors())
                                        .contains(
                                                "item ja.w: unknown source nowhere",
                                                "item ja.w: unknown example sentence missing"));
    }

    @Test
    void languageRules_checkKeyPrefixLevelAndReadingKinds() {
        String bad =
                """
                words:
                  - key: xx.word.a
                    status: draft
                    source: ai
                    reading: a
                    meaningsVi: [a]
                  - key: ja.word.b
                    status: draft
                    source: ai
                    reading: たべる
                    meaningsVi: [ăn]
                    level: hsk1
                characters:
                  - key: ja.kanji.c
                    character: 学
                    meaningsVi: [học]
                    readings: {on: [ガク], pinyin: [xué]}
                    status: draft
                    source: ai
                courses:
                  - key: c
                    language: xx
                    title: X
                    position: 1
                    status: draft
                """;

        assertThatThrownBy(() -> ContentBundle.load(List.of(file(SOURCES), file(bad)), true))
                .isInstanceOfSatisfying(
                        ContentValidationException.class,
                        e ->
                                assertThat(e.getErrors())
                                        .contains(
                                                "item xx.word.a: key must start with a known"
                                                        + " language code (ja.…)",
                                                "item ja.word.b: level must be one of [N5, N4, N3,"
                                                        + " N2, N1] for ja",
                                                "item ja.kanji.c: ja has no PINYIN readings",
                                                "course c: unknown language xx"));
    }

    @Test
    void englishWords_needHeadwordPartOfSpeechIpaAndPlainForms() {
        String bad =
                """
                words:
                  - key: en.word.a
                    status: draft
                    source: ai
                    reading: /wɔtɚ/
                    meaningsVi: [nước]
                  - key: en.word.b
                    written: go
                    status: draft
                    source: ai
                    reading: ɡoʊ
                    meaningsVi: [đi]
                    partOfSpeech: [verb]
                    forms: [Went]
                    level: n5
                  - key: ja.word.c
                    status: draft
                    source: ai
                    reading: たべる
                    meaningsVi: [ăn]
                    forms: [たべた]
                kana:
                  - key: en.kana.a
                    character: あ
                    romaji: a
                    script: hiragana
                    group: basic
                    row: a
                    position: 1
                    status: draft
                    source: ai
                """;

        assertThatThrownBy(() -> ContentBundle.load(List.of(file(SOURCES), file(bad)), true))
                .isInstanceOfSatisfying(
                        ContentValidationException.class,
                        e ->
                                assertThat(e.getErrors())
                                        .contains(
                                                "item en.word.a: reading must be a US IPA"
                                                        + " transcription without slashes, e.g."
                                                        + " ˈwɔtɚ",
                                                "item en.word.a: written is required",
                                                "item en.word.a: partOfSpeech must have at least"
                                                        + " one entry",
                                                "item en.word.b: forms must be single lower-case"
                                                        + " words",
                                                "item en.word.b: level must be one of [A1, A2,"
                                                        + " B1, B2, C1, C2] for en",
                                                "item ja.word.c: forms are not used for ja",
                                                "item en.kana.a: en has no kana"));
    }

    @Test
    void englishWord_formsAreItsIrregularOnesPlusTheRegularOnes() {
        String words =
                """
                words:
                  - key: en.word.go
                    written: go
                    status: draft
                    source: ai
                    reading: ɡoʊ
                    meaningsVi: [đi]
                    partOfSpeech: [verb]
                    forms: [went, gone]
                    level: a1
                """;

        var word = ContentBundle.load(List.of(file(SOURCES), file(words)), true).words().getFirst();

        assertThat(ContentBundle.wordForms(word))
                .containsExactly("went", "gone", "goes", "goed", "going");
    }

    @Test
    void characterReadings_keepTheirKindAndOrder() {
        String yaml =
                """
                characters:
                  - key: ja.kanji.gaku
                    character: 学
                    meaningsVi: [học]
                    readings: {on: [ガク], kun: ["まな(ぶ)"]}
                    level: n5
                    status: draft
                    source: ai
                """;

        ContentDocument.CharacterDef c =
                ContentBundle.load(List.of(file(SOURCES), file(yaml)), true)
                        .characters()
                        .getFirst();

        assertThat(c.readings())
                .containsExactly(
                        java.util.Map.entry(
                                com.learnflow.backend.curriculum.domain.ReadingKind.ON,
                                List.of("ガク")),
                        java.util.Map.entry(
                                com.learnflow.backend.curriculum.domain.ReadingKind.KUN,
                                List.of("まな(ぶ)")));
        assertThat(ContentBundle.levelCode(c.level())).isEqualTo("N5");
    }

    @Test
    void unknownField_isAParseError() {
        assertThatThrownBy(() ->
                        ContentBundle.load(
                                List.of(file("sources:\n  - key: a\n    nmae: typo\n")), true))
                .isInstanceOf(ContentValidationException.class)
                .hasMessageContaining("cannot parse");
    }

    private static String sentence(String key, String status, String furigana) {
        return """
          - key: %s
            status: %s
            source: ai
            text: 先生はあそこよ。
            reading: せんせいはあそこよ。
            furigana: %s
            translationVi: Thầy ở đằng kia.
        """
                .formatted(key, status, furigana);
    }

    private static String passage(
            String key, String lesson, String kind, String status, String... lines) {
        return """
          - key: %s
            lesson: %s
            kind: %s
            title: Hội thoại
            status: %s
            source: ai
            lines:
        %s
        """
                .formatted(key, lesson, kind, status, String.join("\n", lines));
    }

    private static String line(String speaker, String sentence) {
        return speaker == null
                ? "      - sentence: " + sentence
                : "      - { speaker: '" + speaker + "', sentence: " + sentence + " }";
    }

    private static List<ContentFile> withPassages(String sentenceStatus, String... passages) {
        return List.of(
                file(SOURCES),
                file(COURSE),
                file(unit("reviewed", "reviewed", "ja.w")),
                file("words:\n" + word("ja.w", "reviewed")),
                file(
                        "sentences:\n"
                                + sentence("ja.s1", sentenceStatus, "先生[せんせい]はあそこよ。")
                                + sentence("ja.s2", "reviewed", "先生[せんせい]はあそこよ。")),
                file("passages:\n" + String.join("", passages)));
    }

    @Test
    void passage_namesItsLessonAndKeepsLinesInOrder() {
        ContentBundle bundle =
                ContentBundle.load(
                        withPassages(
                                "reviewed",
                                passage(
                                        "ja.p",
                                        "l",
                                        "dialogue",
                                        "reviewed",
                                        line("A", "ja.s2"),
                                        line("B", "ja.s1"))),
                        false);

        assertThat(bundle.passages())
                .singleElement()
                .satisfies(p -> {
                    assertThat(p.lesson()).isEqualTo("l");
                    assertThat(p.lines())
                            .extracting(ContentDocument.LineDef::sentence)
                            .containsExactly("ja.s2", "ja.s1");
                });
        assertThat(bundle.sentences())
                .extracting(ContentDocument.SentenceDef::furigana)
                .containsOnly("先生[せんせい]はあそこよ。");
    }

    @Test
    void draftPassage_dropsWithoutBreakingItsReviewedLesson() {
        ContentBundle bundle =
                ContentBundle.load(
                        withPassages(
                                "draft",
                                passage("ja.p", "l", "reading", "draft", line(null, "ja.s1"))),
                        false);

        assertThat(bundle.passages()).isEmpty();
        assertThat(ContentBundle.lessonsOf(bundle.units().getFirst())).hasSize(1);
    }

    @Test
    void reviewedPassageWithDraftSentence_isAnErrorWithoutDrafts() {
        assertThatThrownBy(() ->
                        ContentBundle.load(
                                withPassages(
                                        "draft",
                                        passage(
                                                "ja.p",
                                                "l",
                                                "reading",
                                                "reviewed",
                                                line(null, "ja.s1"))),
                                false))
                .isInstanceOf(ContentValidationException.class)
                .hasMessageContaining("passage ja.p: unknown or draft sentence ja.s1");
    }

    @Test
    void passageShapeProblems_areAllReported() {
        assertThatThrownBy(() ->
                        ContentBundle.load(
                                withPassages(
                                        "reviewed",
                                        passage(
                                                "ja.p1",
                                                "l",
                                                "dialogue",
                                                "reviewed",
                                                line(null, "ja.s1"),
                                                line("A", "ja.s1")),
                                        passage(
                                                "ja.p2",
                                                "l",
                                                "reading",
                                                "reviewed",
                                                line("A", "ja.s2"))),
                                true))
                .isInstanceOf(ContentValidationException.class)
                .hasMessageContaining("passage ja.p1: every dialogue line needs a speaker")
                .hasMessageContaining("passage ja.p2: a reading text has no speakers");
    }

    @Test
    void passageReferenceProblems_areAllReported() {
        assertThatThrownBy(() ->
                        ContentBundle.load(
                                withPassages(
                                        "reviewed",
                                        passage(
                                                "ja.p1",
                                                "l",
                                                "reading",
                                                "reviewed",
                                                line(null, "ja.missing")),
                                        passage(
                                                "ja.p2",
                                                "l",
                                                "reading",
                                                "reviewed",
                                                line(null, "ja.s1")),
                                        passage(
                                                "ja.p3",
                                                "nope",
                                                "reading",
                                                "reviewed",
                                                line(null, "ja.s2"))),
                                true))
                .isInstanceOf(ContentValidationException.class)
                .hasMessageContaining("passage ja.p1: unknown sentence ja.missing")
                .hasMessageContaining("lesson l has more than one passage")
                .hasMessageContaining("passage ja.p3: unknown lesson nope");
    }

    @Test
    void sentenceFurigana_mustMatchTextAndReading() {
        List<ContentFile> files =
                List.of(
                        file(SOURCES),
                        file("sentences:\n" + sentence("ja.s", "reviewed", "先生[せんせ]はあそこよ。")));

        assertThatThrownBy(() -> ContentBundle.load(files, true))
                .isInstanceOf(ContentValidationException.class)
                .hasMessageContaining("item ja.s: furigana readings must spell the reading");
    }

    /** CI guard: the real content must import in prod mode (no drafts) as well as in local mode. */
    @Test
    void shippedContent_isValidWithAndWithoutDrafts() throws IOException {
        Resource[] resources =
                new PathMatchingResourcePatternResolver()
                        .getResources("classpath*:content/**/*.yaml");
        List<ContentFile> files = new ArrayList<>();
        for (Resource r : resources) {
            files.add(
                    new ContentFile(
                            r.getDescription(), r.getContentAsString(StandardCharsets.UTF_8)));
        }
        assertThat(files).isNotEmpty();

        ContentBundle bundle = ContentBundle.load(files, true);
        assertThat(bundle.kana()).hasSize(208);
        assertThat(bundle.characters()).hasSize(284);
        // Every unit closes with a task, every passage asks its main idea and a detail (D115).
        assertThat(bundle.units()).allSatisfy(u -> assertThat(u.task()).as(u.key()).isNotNull());
        assertThat(bundle.passages())
                .allSatisfy(p -> {
                    assertThat(p.gist()).as(p.key()).hasSizeGreaterThan(2);
                    assertThat(p.answers()).as(p.key()).hasSizeGreaterThan(2);
                });
        ContentBundle.load(files, false);

        // In no course does picking the longest option beat chance by more than ten points.
        Map<String, List<List<String>>> options = new TreeMap<>();
        for (PassageDef p : bundle.passages()) {
            String course = p.lesson().replaceFirst("\\.u\\d.*", "");
            options.computeIfAbsent(course + " gist", k -> new ArrayList<>()).add(p.gist());
            options.computeIfAbsent(course + " answers", k -> new ArrayList<>()).add(p.answers());
        }
        assertThat(options)
                .allSatisfy((name, questions) -> {
                    double advantage =
                            questions.stream()
                                    .mapToDouble(ContentBundleTest::longestAdvantage)
                                    .average()
                                    .orElseThrow();
                    assertThat(advantage).as(name).isLessThan(0.1);
                });
    }

    /** How often picking the longest option finds the first, right one, less picking blindly. */
    private static double longestAdvantage(List<String> options) {
        int longest = options.stream().mapToInt(String::length).max().orElseThrow();
        long ties = options.stream().filter(o -> o.length() == longest).count();
        double hit = options.getFirst().length() == longest ? 1.0 / ties : 0;
        return hit - 1.0 / options.size();
    }

    @Test
    void taskAndPassageQuestions_problemsAreAllReported() {
        String unit =
                """
                courses:
                  - { key: ja.c, language: ja, title: C, position: 1, status: draft }
                units:
                  - key: ja.u
                    course: ja.c
                    position: 1
                    title: U
                    status: draft
                    task: { steps: [], listen: [ja.nope], model: [] }
                    lessons: []
                passages:
                  - key: ja.p
                    lesson: l
                    kind: reading
                    title: P
                    status: draft
                    source: src
                    gist: [one]
                    question: Q?
                    lines: []
                  - key: ja.p2
                    lesson: l
                    kind: reading
                    title: P
                    status: draft
                    source: src
                    answers: [same, same]
                    lines: []
                """;
        assertThatThrownBy(() -> ContentBundle.load(List.of(file(unit)), true))
                .hasMessageContaining("a task needs steps and model sentences")
                .hasMessageContaining("ja.p: gist needs at least two different options")
                .hasMessageContaining("ja.p: question and answers go together")
                .hasMessageContaining("ja.p2: answers needs at least two different options")
                .hasMessageContaining("ja.p2: question and answers go together");
    }
}
