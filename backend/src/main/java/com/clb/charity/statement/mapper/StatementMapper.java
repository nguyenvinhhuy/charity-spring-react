package com.clb.charity.statement.mapper;

import com.clb.charity.statement.domain.Statement;
import com.clb.charity.statement.dto.request.StatementRequest;
import com.clb.charity.statement.dto.response.StatementResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

/** MapStruct mapping between {@link Statement} entities and statement DTOs. */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface StatementMapper {

    /**
     * Maps a statement to its response representation.
     *
     * @param statement the source entity
     * @return the statement response DTO
     */
    StatementResponse toResponse(Statement statement);

    /**
     * Builds a new statement entity from a request.
     *
     * @param req the create request
     * @return the new, unpersisted entity
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Statement toEntity(StatementRequest req);

    /**
     * Copies editable fields from a request onto an existing statement.
     *
     * @param req the update request
     * @param entity the target entity to mutate
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void updateEntity(StatementRequest req, @MappingTarget Statement entity);
}
