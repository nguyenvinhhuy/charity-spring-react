package com.clb.charity.program.domain;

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
import java.time.LocalDate;

@Entity
@Table(name = "program_beneficiaries")
@Getter
@Setter
@NoArgsConstructor
public class ProgramBeneficiary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private @Nullable Long id;

    // Owning program id; the same feature, so the table keeps a real foreign key but the entity stays by-id.
    @Column(name = "program_id", nullable = false)
    private Long programId;

    // Related campaign id — referenced by id only, no JPA relation (module boundary).
    @Column(name = "campaign_id")
    private @Nullable Long campaignId;

    // Full name is internal only; public responses always mask it.
    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(length = 150)
    private @Nullable String area;

    @Column(name = "support_description", nullable = false, length = 500)
    private String supportDescription;

    @Column
    private @Nullable Long amount;

    @Column(name = "supported_on")
    private @Nullable LocalDate supportedOn;

    @Column(length = 500)
    private @Nullable String note;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private @Nullable Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private @Nullable Instant updatedAt;
}
