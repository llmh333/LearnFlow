package com.learnflow.backend.language;

import com.learnflow.backend.common.error.NotFoundException;
import com.learnflow.backend.language.domain.Language;
import com.learnflow.backend.language.dto.response.LanguageResponse;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LanguageService {

    private final LanguageRepository languageRepository;

    public LanguageService(LanguageRepository languageRepository) {
        this.languageRepository = languageRepository;
    }

    /** Enabled languages only (D3). */
    public List<LanguageResponse> listAll() {
        return languageRepository.findAllByEnabledTrueOrderByIdAsc().stream()
                .map(LanguageResponse::from)
                .toList();
    }

    /** An enabled language by its code; empty for an unknown or switched-off one (D70). */
    public Optional<Language> findEnabled(String code) {
        return languageRepository.findByCode(code).filter(Language::isEnabled);
    }

    /** Used by other modules (e.g. vocabulary) to resolve a language by its short code. */
    public Language getByCode(String code) {
        return languageRepository
                .findByCode(code)
                .orElseThrow(() -> new NotFoundException("Unknown language code: " + code));
    }
}
