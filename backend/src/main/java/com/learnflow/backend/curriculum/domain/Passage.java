package com.learnflow.backend.curriculum.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A lesson's dialogue or reading text (D44); at most one per lesson. */
@Entity
@Table(name = "passage")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Passage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "content_key", nullable = false, unique = true)
    private String contentKey;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lesson_id", unique = true)
    private Lesson lesson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PassageKind kind;

    @Column(nullable = false)
    private String title;

    /** The main idea, then wrong ones (D115); empty when there is no such question. */
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(nullable = false, columnDefinition = "text[]")
    private List<String> gist = new ArrayList<>();

    private String question;

    /** Options of {@link #question}, the right one first. */
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(nullable = false, columnDefinition = "text[]")
    private List<String> answers = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContentStatus status;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_id")
    private ContentSource source;

    @ElementCollection
    @CollectionTable(name = "passage_line", joinColumns = @JoinColumn(name = "passage_id"))
    @OrderColumn(name = "position")
    private List<PassageLine> lines = new ArrayList<>();

    public Passage(String contentKey) {
        this.contentKey = contentKey;
    }

    public void update(
            Lesson lesson,
            PassageKind kind,
            String title,
            ContentStatus status,
            ContentSource source,
            List<PassageLine> lines) {
        this.lesson = lesson;
        this.kind = kind;
        this.title = title;
        this.status = status;
        this.source = source;
        if (!this.lines.equals(lines)) {
            this.lines.clear();
            this.lines.addAll(lines);
        }
    }

    public void updateQuestions(List<String> gist, String question, List<String> answers) {
        this.gist = new ArrayList<>(gist);
        this.question = question;
        this.answers = new ArrayList<>(answers);
    }
}
