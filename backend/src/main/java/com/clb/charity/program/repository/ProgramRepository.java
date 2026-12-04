package com.clb.charity.program.repository;

import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.domain.Program;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProgramRepository extends JpaRepository<Program, Long> {

    Optional<Program> findBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Program> findAllByOrderByDisplayOrderAscIdAsc();

    List<Program> findByActiveTrueOrderByDisplayOrderAscIdAsc();

    List<Program> findByActiveTrueAndProgramGroupOrderByDisplayOrderAscIdAsc(ProgramGroup programGroup);

    /**
     * Lists the ids of the active programs in a group.
     *
     * @param group the program group
     * @return the program ids
     */
    @Query("SELECT p.id FROM Program p WHERE p.active = true AND p.programGroup = :group")
    List<Long> findActiveIdsByGroup(@Param("group") ProgramGroup group);
}
