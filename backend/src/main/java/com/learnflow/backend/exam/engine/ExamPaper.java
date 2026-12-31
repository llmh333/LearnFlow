package com.learnflow.backend.exam.engine;

import com.learnflow.backend.curriculum.engine.FuriganaParser;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.function.Predicate;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/**
 * A mock exam (D127): sections with a time limit, groups of one question type, questions. A paper
 * that breaks the rules cannot be built, so a bad file stops the start-up instead of an exam.
 *
 * @param course the course the exam closes; it is locked with it (D125)
 * @param pass total needed, out of {@link #LANGUAGE_MAX} + {@link #LISTENING_MAX}
 */
public record ExamPaper(String key, String course, String title, int pass, List<Section> sections) {

    /** JLPT N5 and N4 give one score for vocabulary, grammar and reading, and one for listening. */
    public static final int LANGUAGE_MAX = 120;

    public static final int LISTENING_MAX = 60;
    static final int LANGUAGE_MIN = 38;
    static final int LISTENING_MIN = 19;

    private static final ObjectMapper MAPPER =
            JsonMapper.builder()
                    .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                    // A flag left out is false; a number left out becomes 0, refused below.
                    .disable(DeserializationFeature.FAIL_ON_NULL_FOR_PRIMITIVES)
                    .build();

    public record Section(String name, int minutes, boolean listening, List<Group> groups) {
        public Section {
            requireText(name, "section name");
            require(minutes > 0, "minutes of " + name);
            require(groups != null && !groups.isEmpty(), "groups of " + name);
            for (Group group : groups) {
                for (Question q : group.questions()) {
                    require(listening != q.script().isEmpty(), "script of a question in " + name);
                }
            }
        }
    }

    /**
     * @param tip how to practise this question type
     * @param text a text all the questions are about, or null
     * @param spoken the options are only heard, as in the last listening parts
     */
    public record Group(
            String name,
            String ask,
            String tip,
            String text,
            boolean spoken,
            List<Question> questions) {
        public Group {
            requireText(name, "group name");
            requireText(ask, "ask of " + name);
            requireText(tip, "tip of " + name);
            requireFurigana(text);
            require(questions != null && !questions.isEmpty(), "questions of " + name);
        }
    }

    /**
     * Japanese text has furigana in brackets; the tested word is in braces.
     *
     * @param answer the right option, from 1
     * @param why shown after the exam
     */
    public record Question(
            String text, List<Line> script, List<String> options, int answer, String why) {
        public Question {
            script = script == null ? List.of() : script;
            require(text != null || !script.isEmpty(), "text or script of a question");
            requireFurigana(text);
            String at = text == null ? script.getFirst().text() : text;
            require(
                    options != null && options.size() >= 3 && options.size() <= 4,
                    "options: " + at);
            require(new HashSet<>(options).size() == options.size(), "same option twice: " + at);
            options.forEach(ExamPaper::requireFurigana);
            require(answer >= 1 && answer <= options.size(), "answer: " + at);
            requireText(why, "why: " + at);
        }
    }

    public record Line(Speaker who, String text) {
        public Line {
            Objects.requireNonNull(who, "speaker");
            requireText(text, "line of a script");
            requireFurigana(text);
        }
    }

    public enum Speaker {
        narrator,
        man,
        woman
    }

    /**
     * An estimate: the share of right answers. The real test weighs questions by difficulty.
     *
     * @param listening null when that part was left out; then there is no verdict either
     */
    public record Score(int language, Integer listening) {}

    public ExamPaper {
        requireText(key, "exam key");
        requireText(course, "course of " + key);
        requireText(title, "title of " + key);
        require(pass > 0 && pass <= LANGUAGE_MAX + LISTENING_MAX, "pass of " + key);
        require(sections != null, "sections of " + key);
        require(
                sections.stream().anyMatch(Section::listening)
                        && !sections.stream().allMatch(Section::listening),
                "a language and a listening section in " + key);
    }

    public static ExamPaper parse(String yaml) {
        Object tree = new Yaml(new SafeConstructor(new LoaderOptions())).load(yaml);
        return MAPPER.convertValue(tree, ExamPaper.class);
    }

    public List<Question> questions() {
        return questions(s -> true);
    }

    private List<Question> questions(Predicate<Section> in) {
        return sections.stream()
                .filter(in)
                .flatMap(s -> s.groups().stream())
                .flatMap(g -> g.questions().stream())
                .toList();
    }

    /**
     * @param answers option numbers in question order, 0 for none
     * @throws IllegalArgumentException when they do not fit the paper
     */
    public Score score(List<Integer> answers, boolean withListening) {
        List<Question> all = questions();
        require(answers.size() == all.size(), "one answer per question");
        int at = 0;
        int language = 0;
        int listening = 0;
        for (Section section : sections) {
            for (Group group : section.groups()) {
                for (Question q : group.questions()) {
                    int answer = answers.get(at++);
                    require(answer >= 0 && answer <= q.options().size(), "answer " + at);
                    if (answer == q.answer()) {
                        if (section.listening()) {
                            listening++;
                        } else {
                            language++;
                        }
                    }
                }
            }
        }
        int listeningCount = questions(Section::listening).size();
        return new Score(
                scale(language, all.size() - listeningCount, LANGUAGE_MAX),
                withListening ? scale(listening, listeningCount, LISTENING_MAX) : null);
    }

    /** Whether the score would pass; null without the listening part. */
    public Boolean passed(Score score) {
        if (score.listening() == null) {
            return null;
        }
        return score.language() + score.listening() >= pass
                && score.language() >= LANGUAGE_MIN
                && score.listening() >= LISTENING_MIN;
    }

    private static int scale(int right, int count, int max) {
        return Math.round((float) right * max / count);
    }

    private static void requireText(String value, String what) {
        require(value != null && !value.isBlank(), what);
    }

    /** The part in braces is marked up apart, so furigana must not cross them. */
    private static void requireFurigana(String text) {
        if (text != null) {
            for (String part : text.split("[{}]")) {
                FuriganaParser.parse(part);
            }
        }
    }

    private static void require(boolean ok, String what) {
        if (!ok) {
            throw new IllegalArgumentException("Exam paper: bad or missing " + what);
        }
    }
}
