package com.learnflow.backend.curriculum;

import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.curriculum.domain.ContentStatus;
import com.learnflow.backend.curriculum.domain.KanaScript;
import com.learnflow.backend.curriculum.domain.Lesson;
import com.learnflow.backend.curriculum.domain.Unit;
import com.learnflow.backend.curriculum.domain.Word;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import com.learnflow.backend.curriculum.dto.response.GrammarItemResponse;
import com.learnflow.backend.curriculum.dto.response.HanCharacterItemResponse;
import com.learnflow.backend.curriculum.dto.response.KanaResponse;
import com.learnflow.backend.curriculum.dto.response.LessonContentResponse;
import com.learnflow.backend.curriculum.dto.response.PassageResponse;
import com.learnflow.backend.curriculum.dto.response.SentenceItemResponse;
import com.learnflow.backend.curriculum.dto.response.UnitTaskResponse;
import com.learnflow.backend.curriculum.dto.response.WordItemResponse;
import com.learnflow.backend.curriculum.engine.ContentBundle;
import com.learnflow.backend.curriculum.engine.LanguageRules;
import com.learnflow.backend.curriculum.engine.WordQuestions;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read side of the global curriculum. Content is shared by all users, so no userId here. */
@Service
@Transactional(readOnly = true)
public class CurriculumService {

    private final CourseRepository courseRepository;
    private final UnitRepository unitRepository;
    private final LessonRepository lessonRepository;
    private final KanaRepository kanaRepository;
    private final WordRepository wordRepository;
    private final HanCharacterRepository hanCharacterRepository;
    private final PassageRepository passageRepository;
    private final ExampleSentenceRepository sentenceRepository;
    private final GrammarPointRepository grammarRepository;
    private final boolean includeDrafts;

    /** How many items a distractor pool holds. */
    static final int POOL_SIZE = 200;

    public CurriculumService(
            CourseRepository courseRepository,
            UnitRepository unitRepository,
            LessonRepository lessonRepository,
            KanaRepository kanaRepository,
            WordRepository wordRepository,
            HanCharacterRepository hanCharacterRepository,
            PassageRepository passageRepository,
            ExampleSentenceRepository sentenceRepository,
            GrammarPointRepository grammarRepository,
            ContentProperties contentProperties) {
        this.grammarRepository = grammarRepository;
        this.sentenceRepository = sentenceRepository;
        this.passageRepository = passageRepository;
        this.wordRepository = wordRepository;
        this.hanCharacterRepository = hanCharacterRepository;
        this.includeDrafts = contentProperties.includeDrafts();
        this.courseRepository = courseRepository;
        this.unitRepository = unitRepository;
        this.lessonRepository = lessonRepository;
        this.kanaRepository = kanaRepository;
    }

    // shortcut: lazy-loads units/lessons/items per course (N+1); fine for a few courses, add a
    // fetch
    // join when the tree grows past N5–N3.
    public List<CourseResponse> listCourses() {
        return courseRepository.findAllByOrderByPositionAsc().stream()
                .map(CourseResponse::from)
                .toList();
    }

    /** Courses of one language, in order (D70). */
    public List<CourseResponse> listCourses(String language) {
        return listCourses().stream().filter(c -> c.language().equals(language)).toList();
    }

    /** Whether words of this language are separated by spaces (D74, D75). */
    public boolean separatesWords(String language) {
        return LanguageRules.forCode(language).map(LanguageRules::separatesWords).orElse(false);
    }

    /** Whether learned words of this language are asked by spelling rather than reading (D73). */
    public boolean asksSpelling(String language) {
        return LanguageRules.forCode(language)
                .map(rules -> rules.wordQuestions() == WordQuestions.SPELLING)
                .orElse(false);
    }

    /** Language of any content item, lesson or unit, from its key (D18): ja.n5.u01.l01 → ja. */
    public String languageOfKey(String key) {
        return ContentBundle.languageOf(key);
    }

    /** One course tree (units and lessons in order); 404 for an unknown key. */
    public CourseResponse getCourse(String courseKey) {
        return courseRepository
                .findByContentKey(courseKey)
                .map(CourseResponse::from)
                .orElseThrow(() -> new NotFoundException("Course not found: " + courseKey));
    }

    /** A lesson and what it teaches; 404 for an unknown key. */
    public LessonContentResponse getLessonContent(String lessonKey) {
        Lesson lesson =
                lessonRepository
                        .findByContentKey(lessonKey)
                        .orElseThrow(() -> new NotFoundException("Lesson not found: " + lessonKey));
        // A passage that went back to draft stays in the DB; only show it where drafts are shown.
        PassageResponse passage =
                passageRepository
                        .findByLesson_Id(lesson.getId())
                        .filter(p -> includeDrafts || p.getStatus() == ContentStatus.REVIEWED)
                        .map(PassageResponse::from)
                        .orElse(null);
        return LessonContentResponse.from(lesson, passage);
    }

    /** The task closing a unit (D115); 404 when the unit has none. */
    public UnitTaskResponse getUnitTask(String unitKey) {
        Unit unit =
                unitRepository
                        .findByContentKey(unitKey)
                        .filter(u -> !u.getTaskSteps().isEmpty())
                        .orElseThrow(() -> new NotFoundException("Unit has no task: " + unitKey));
        return new UnitTaskResponse(
                unit.getContentKey(),
                unit.getTitle(),
                List.copyOf(unit.getTaskSteps()),
                sentencesInOrder(unit.getTaskListen()),
                sentencesInOrder(unit.getTaskModel()));
    }

    private List<SentenceItemResponse> sentencesInOrder(List<String> keys) {
        Map<String, SentenceItemResponse> byKey =
                sentenceRepository.findByContentKeyIn(keys).stream()
                        .map(SentenceItemResponse::from)
                        .collect(Collectors.toMap(SentenceItemResponse::key, s -> s));
        return keys.stream().map(byKey::get).toList();
    }

    /** Lesson id by key for the keys that exist. */
    public Map<String, Long> lessonIds(Collection<String> keys) {
        return lessonRepository.findByContentKeyIn(keys).stream()
                .collect(Collectors.toMap(Lesson::getContentKey, Lesson::getId));
    }

    /** The ids among {@code ids} that are example sentences. */
    public Set<Long> existingSentenceIds(Collection<Long> ids) {
        return Set.copyOf(sentenceRepository.findExistingIds(ids));
    }

    /** The example sentences among {@code ids}, in no particular order. */
    public List<SentenceItemResponse> getSentences(Collection<Long> ids) {
        return sentenceRepository.findAllById(ids).stream()
                .map(SentenceItemResponse::from)
                .toList();
    }

    /** The grammar points among {@code ids}, with their examples. */
    public List<GrammarItemResponse> getGrammarPoints(Collection<Long> ids) {
        return grammarRepository.findAllById(ids).stream().map(GrammarItemResponse::from).toList();
    }

    /** Word classes for grammar cloze options in a language (D63); empty for an unknown one. */
    public List<List<String>> grammarClozeClasses(String language) {
        return LanguageRules.forCode(language)
                .map(LanguageRules::grammarClozeClasses)
                .orElse(List.of());
    }

    /** Options never offered against an answer in a language (D63). */
    public Map<String, Set<String>> grammarClozeExclusions(String language) {
        return LanguageRules.forCode(language)
                .map(LanguageRules::grammarClozeExclusions)
                .orElse(Map.of());
    }

    /**
     * The verb {@code word} is a form of, as [base, third person, -ing form]; empty when it is not
     * a verb of the content. Only for a language with spaces (D114).
     */
    public List<String> verbForms(String language, String word) {
        LanguageRules rules = LanguageRules.forCode(language).orElse(null);
        // be, have and do are not regular in the third person, and other questions ask for them.
        return rules == null || !rules.separatesWords()
                ? List.of()
                : wordRepository.findByHeadwordOrForm(language, includeDrafts, word).stream()
                        .filter(w -> w.getPartOfSpeech().contains("verb"))
                        .map(Word::getWritten)
                        .filter(w -> !Set.of("be", "have", "do").contains(w))
                        .findFirst()
                        .map(w -> {
                            List<String> forms = rules.inflections(w, List.of("verb"));
                            return List.of(w, forms.getFirst(), forms.getLast());
                        })
                        .orElse(List.of());
    }

    /** Every kana of one script in table order. */
    public List<KanaResponse> listKana(KanaScript script) {
        return kanaRepository.findByScriptOrderByPositionAsc(script).stream()
                .map(KanaResponse::from)
                .toList();
    }

    public List<KanaResponse> getKana(Collection<Long> ids) {
        return kanaRepository.findAllById(ids).stream().map(KanaResponse::from).toList();
    }

    public List<WordItemResponse> getWords(Collection<Long> ids) {
        return wordRepository.findAllById(ids).stream().map(WordItemResponse::from).toList();
    }

    public List<HanCharacterItemResponse> getHanCharacters(Collection<Long> ids) {
        return hanCharacterRepository.findAllById(ids).stream()
                .map(HanCharacterItemResponse::from)
                .toList();
    }

    /**
     * Words of one language and level (null = any) to draw multiple-choice distractors from; drafts
     * only where drafts are imported.
     */
    public List<WordItemResponse> wordPool(String language, String level) {
        PageRequest page = PageRequest.of(0, POOL_SIZE);
        return (level == null
                        ? wordRepository.findPoolAnyLevel(language, includeDrafts, page)
                        : wordRepository.findPool(language, level, includeDrafts, page))
                .stream().map(WordItemResponse::from).toList();
    }

    public List<HanCharacterItemResponse> hanCharacterPool(String language, String level) {
        PageRequest page = PageRequest.of(0, POOL_SIZE);
        return (level == null
                        ? hanCharacterRepository.findPoolAnyLevel(language, includeDrafts, page)
                        : hanCharacterRepository.findPool(language, level, includeDrafts, page))
                .stream().map(HanCharacterItemResponse::from).toList();
    }
}
