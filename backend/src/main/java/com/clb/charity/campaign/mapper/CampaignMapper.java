package com.clb.charity.campaign.mapper;

import com.clb.charity.campaign.domain.Campaign;
import com.clb.charity.campaign.domain.CampaignImage;
import com.clb.charity.campaign.dto.request.CampaignImageRequest;
import com.clb.charity.campaign.dto.request.CreateCampaignRequest;
import com.clb.charity.campaign.dto.request.UpdateCampaignRequest;
import com.clb.charity.campaign.dto.response.CampaignDetailResponse;
import com.clb.charity.campaign.dto.response.CampaignImageResponse;
import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.program.dto.response.ProgramRefResponse;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

/** MapStruct mapping between {@link Campaign} entities and campaign DTOs. */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface CampaignMapper {

    /**
     * Maps a campaign to its list-summary representation.
     *
     * @param campaign the source entity
     * @param program the campaign's program reference, or null when it has none
     * @return the summary DTO
     */
    @Mapping(target = "id", source = "campaign.id")
    @Mapping(target = "slug", source = "campaign.slug")
    @Mapping(target = "program", source = "program")
    CampaignSummaryResponse toSummary(Campaign campaign, @Nullable ProgramRefResponse program);

    /**
     * Maps a campaign to its full detail representation.
     *
     * @param campaign the source entity
     * @param program the campaign's program reference, or null when it has none
     * @return the detail DTO
     */
    @Mapping(target = "id", source = "campaign.id")
    @Mapping(target = "slug", source = "campaign.slug")
    @Mapping(target = "program", source = "program")
    CampaignDetailResponse toDetail(Campaign campaign, @Nullable ProgramRefResponse program);

    /**
     * Maps an album photo to its response representation.
     *
     * @param image the source entity
     * @return the image DTO
     */
    CampaignImageResponse toImageResponse(CampaignImage image);

    /**
     * Builds a new album photo entity from a request item (campaign and sort order are set by the service).
     *
     * @param req the image request item
     * @return the new, unpersisted entity
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "campaign", ignore = true)
    @Mapping(target = "sortOrder", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    CampaignImage toImageEntity(CampaignImageRequest req);

    /**
     * Builds a new campaign entity from a create request (slug, createdBy and images are set by the service).
     *
     * @param req the create request
     * @return the new, unpersisted entity
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "slug", ignore = true)
    @Mapping(target = "images", ignore = true)
    @Mapping(target = "currentAmount", ignore = true)
    @Mapping(target = "donorCount", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "statementUrl", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Campaign toEntity(CreateCampaignRequest req);

    /**
     * Copies editable fields from an update request onto an existing campaign (the album is synced by the service).
     *
     * @param req the update request
     * @param entity the target entity to mutate
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "slug", ignore = true)
    @Mapping(target = "images", ignore = true)
    @Mapping(target = "currentAmount", ignore = true)
    @Mapping(target = "donorCount", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(UpdateCampaignRequest req, @MappingTarget Campaign entity);
}
