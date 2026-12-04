package com.clb.charity.program.domain;

import com.clb.charity.common.model.ProgramGroup;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.jspecify.annotations.Nullable;

import java.time.Instant;

@Entity
@Table(name = "programs")
@Getter
@Setter
@NoArgsConstructor
public class Program {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private @Nullable Long id;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String name;

    @Column(name = "name_en", length = 255)
    private @Nullable String nameEn;

    @Enumerated(EnumType.STRING)
    @Column(name = "program_group", nullable = false, length = 20)
    private ProgramGroup programGroup;

    // Key of a fixed icon set the frontend renders (e.g. "graduation-cap"), not a URL.
    @Column(nullable = false, length = 30)
    private String icon;

    @Column(length = 500)
    private @Nullable String summary;

    @Column(name = "summary_en", length = 500)
    private @Nullable String summaryEn;

    @Column(columnDefinition = "text")
    private @Nullable String description;

    @Column(name = "description_en", columnDefinition = "text")
    private @Nullable String descriptionEn;

    @Column(name = "schedule_note", length = 200)
    private @Nullable String scheduleNote;

    @Column(name = "schedule_note_en", length = 200)
    private @Nullable String scheduleNoteEn;

    @Column(name = "thumbnail_url", length = 500)
    private @Nullable String thumbnailUrl;

    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private @Nullable Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private @Nullable Instant updatedAt;
}
