package com.learnflow.backend.language.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "language")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Language {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Short id;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String name;

    /** Hidden from the UI until the language has content (D3). */
    @Column(nullable = false)
    private boolean enabled;

    /** BCP 47 tag for the browser voice and speech recognition, e.g. ja-JP (D74). */
    @Column(name = "speech_locale", nullable = false)
    private String speechLocale;

    public Language(String code, String name, boolean enabled, String speechLocale) {
        this.code = code;
        this.name = name;
        this.enabled = enabled;
        this.speechLocale = speechLocale;
    }
}
