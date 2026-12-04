package com.clb.charity.statement.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/** A published financial statement document (PDF) covering a month or a whole year. */
@Entity
@Table(name = "statements")
@Getter
@Setter
@NoArgsConstructor
public class Statement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private @Nullable Long id;

    @Column(nullable = false)
    private String title;

    @Column(name = "title_en", length = 255)
    private @Nullable String titleEn;

    @Column(name = "period_year", nullable = false)
    private int periodYear;

    /** Month 1..12 of the covered period; null means the statement covers the whole year. */
    @Column(name = "period_month")
    private @Nullable Integer periodMonth;

    @Column(name = "file_url", nullable = false, length = 500)
    private String fileUrl;

    @Column(name = "file_size_bytes")
    private @Nullable Long fileSizeBytes;

    @Column(name = "original_name", length = 255)
    private @Nullable String originalName;

    /** Related program id — referenced by id only, no JPA relation (module boundary). */
    @Column(name = "program_id")
    private @Nullable Long programId;

    /** Related campaign id — referenced by id only, no JPA relation (module boundary). */
    @Column(name = "campaign_id")
    private @Nullable Long campaignId;

    /** Related post id — referenced by id only, no JPA relation (module boundary). */
    @Column(name = "post_id")
    private @Nullable Long postId;

    /** Author's member id — referenced by id only, no JPA relation (module boundary). */
    @Column(name = "created_by")
    private @Nullable Long createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private @Nullable Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private @Nullable Instant updatedAt;
}
