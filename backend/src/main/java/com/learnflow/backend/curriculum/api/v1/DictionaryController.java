package com.learnflow.backend.curriculum.api.v1;

import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.common.web.PageResponse;
import com.learnflow.backend.curriculum.DictionaryService;
import com.learnflow.backend.curriculum.dto.response.LevelCountResponse;
import com.learnflow.backend.curriculum.dto.response.LookupResponse;
import com.learnflow.backend.curriculum.dto.response.WordDetailResponse;
import com.learnflow.backend.curriculum.dto.response.WordSummaryResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Dictionary.BASE)
public class DictionaryController {

    private final DictionaryService dictionaryService;

    public DictionaryController(DictionaryService dictionaryService) {
        this.dictionaryService = dictionaryService;
    }

    /** {@code ?lang=ja&q=&level=N5&page=0&size=20}; {@code lang} is required (400 errors.lang). */
    @GetMapping(ApiPaths.V1.Dictionary.WORDS)
    public PageResponse<WordSummaryResponse> searchWords(
            @RequestParam(required = false) String lang,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String level,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return dictionaryService.search(lang, q, level, page, size);
    }

    @GetMapping(ApiPaths.V1.Dictionary.WORD)
    public WordDetailResponse getWord(@PathVariable Long id) {
        return dictionaryService.getWord(id);
    }

    /** {@code ?lang=ja&text=私は学生です。&offset=2}: the word under the tapped character (D46). */
    @GetMapping(ApiPaths.V1.Dictionary.LOOKUP)
    public LookupResponse lookup(
            @RequestParam(required = false) String lang,
            @RequestParam(required = false) String text,
            @RequestParam(required = false) Integer offset) {
        return dictionaryService.lookup(lang, text, offset);
    }

    @GetMapping(ApiPaths.V1.Dictionary.LEVELS)
    public List<LevelCountResponse> countByLevel(@RequestParam(required = false) String lang) {
        return dictionaryService.countByLevel(lang);
    }
}
