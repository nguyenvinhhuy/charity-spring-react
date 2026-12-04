package com.clb.charity.program.mapper;

import com.clb.charity.common.util.NameMaskUtil;
import com.clb.charity.program.domain.Program;
import com.clb.charity.program.domain.ProgramBeneficiary;
import com.clb.charity.program.dto.request.BeneficiaryRequest;
import com.clb.charity.program.dto.request.ProgramRequest;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.BeneficiaryResponse;
import com.clb.charity.program.dto.response.ProgramDetailResponse;
import com.clb.charity.program.dto.response.ProgramRefResponse;
import com.clb.charity.program.dto.response.ProgramResponse;
import com.clb.charity.program.dto.response.ProgramStatsResponse;
import com.clb.charity.program.dto.response.ProgramSummaryResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

// MapStruct mapping between Program / ProgramBeneficiary entities and their DTOs.
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE, imports = NameMaskUtil.class)
public interface ProgramMapper {

    /**
     * Maps a program to the minimal reference other features embed.
     *
     * @param program the source entity
     * @return the reference DTO
     */
    ProgramRefResponse toRef(Program program);

    /**
     * Maps a program to its own-fields representation.
     *
     * @param program the source entity
     * @return the program DTO
     */
    ProgramResponse toResponse(Program program);

    /**
     * Maps a program and its figures to the public list item.
     *
     * @param program the source entity
     * @param stats the program's aggregated figures
     * @return the summary DTO
     */
    @Mapping(target = "stats", source = "stats")
    ProgramSummaryResponse toSummary(Program program, ProgramStatsResponse stats);

    /**
     * Maps a program and its figures to the full detail representation.
     *
     * @param program the source entity
     * @param stats the program's aggregated figures
     * @return the detail DTO
     */
    @Mapping(target = "stats", source = "stats")
    ProgramDetailResponse toDetail(Program program, ProgramStatsResponse stats);

    /**
     * Builds a new program entity from a request (the slug is set by the service).
     *
     * @param req the create request
     * @return the new, unpersisted entity
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "slug", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Program toEntity(ProgramRequest req);

    /**
     * Copies editable fields from a request onto an existing program (the slug never changes).
     *
     * @param req the update request
     * @param entity the target entity to mutate
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "slug", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(ProgramRequest req, @MappingTarget Program entity);

    /**
     * Maps a beneficiary to the staff representation with the full name.
     *
     * @param beneficiary the source entity
     * @return the beneficiary DTO
     */
    BeneficiaryResponse toBeneficiaryResponse(ProgramBeneficiary beneficiary);

    /**
     * Maps a beneficiary to the public representation with a masked name and no internal note.
     *
     * @param beneficiary the source entity
     * @return the public beneficiary DTO
     */
    @Mapping(target = "displayName", expression = "java(NameMaskUtil.mask(beneficiary.getFullName()))")
    BeneficiaryPublicResponse toPublicBeneficiary(ProgramBeneficiary beneficiary);

    /**
     * Builds a new beneficiary entity from a request (the owning program id is set by the service).
     *
     * @param req the create request
     * @return the new, unpersisted entity
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "programId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    ProgramBeneficiary toBeneficiaryEntity(BeneficiaryRequest req);

    /**
     * Copies editable fields from a request onto an existing beneficiary.
     *
     * @param req the update request
     * @param entity the target entity to mutate
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "programId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateBeneficiary(BeneficiaryRequest req, @MappingTarget ProgramBeneficiary entity);
}
