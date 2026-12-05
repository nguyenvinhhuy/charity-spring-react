package com.clb.charity.program;

import com.clb.charity.campaign.dto.response.ProgramCampaignStats;
import com.clb.charity.campaign.service.CampaignService;
import com.clb.charity.common.exception.ProgramDeletionNotAllowedException;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.domain.Program;
import com.clb.charity.program.dto.response.ProgramStatsResponse;
import com.clb.charity.program.dto.response.ProgramSummaryResponse;
import com.clb.charity.program.mapper.ProgramMapper;
import com.clb.charity.program.repository.BeneficiaryTotals;
import com.clb.charity.program.repository.ProgramBeneficiaryRepository;
import com.clb.charity.program.repository.ProgramRepository;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.statement.service.StatementService;
import com.clb.charity.program.service.impl.ProgramInsightServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProgramInsightServiceImplTest {

    private static final Long PROGRAM_ID = 5L;

    @Mock
    private ProgramRepository programRepository;

    @Mock
    private ProgramBeneficiaryRepository beneficiaryRepository;

    @Mock
    private ProgramService programService;

    @Mock
    private CampaignService campaignService;

    @Mock
    private StatementService statementService;

    private final ProgramMapper programMapper = Mappers.getMapper(ProgramMapper.class);

    private ProgramInsightServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new ProgramInsightServiceImpl(
                programRepository, beneficiaryRepository, programMapper, programService, campaignService, statementService);
    }

    private Program program(long id, String slug) {
        Program program = new Program();
        program.setId(id);
        program.setSlug(slug);
        program.setName(slug);
        program.setProgramGroup(ProgramGroup.REGULAR);
        program.setIcon("gift");
        return program;
    }

    @Test
    void statsOf_combinesCampaignAndBeneficiaryTotals() {
        ProgramStatsResponse stats = ProgramInsightServiceImpl.statsOf(
                new ProgramCampaignStats(PROGRAM_ID, 3, 1, 9_000_000L, 40),
                new BeneficiaryTotals(PROGRAM_ID, 12, 6_000_000L));

        assertEquals(3, stats.campaignCount());
        assertEquals(1, stats.activeCampaignCount());
        assertTrue(stats.hasActiveCampaign());
        assertEquals(9_000_000L, stats.totalRaised());
        assertEquals(40, stats.donorCount());
        assertEquals(12, stats.beneficiaryCount());
        assertEquals(6_000_000L, stats.totalSupport());
    }

    @Test
    void statsOf_missingPartsFallBackToZeros() {
        ProgramStatsResponse stats = ProgramInsightServiceImpl.statsOf(null, null);

        assertEquals(0, stats.campaignCount());
        assertFalse(stats.hasActiveCampaign());
        assertEquals(0, stats.totalRaised());
        assertEquals(0, stats.beneficiaryCount());
    }

    @Test
    void listPublic_marksOnlyProgramsWithAnActiveCampaign() {
        when(programRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc())
                .thenReturn(List.of(program(1, "one"), program(2, "two")));
        when(programRepository.findAll()).thenReturn(List.of(program(1, "one"), program(2, "two")));
        when(campaignService.statsByProgram()).thenReturn(List.of(new ProgramCampaignStats(1L, 2, 1, 500L, 3)));
        when(beneficiaryRepository.totalsByProgram()).thenReturn(List.of());

        List<ProgramSummaryResponse> result = service.listPublic(null);

        assertTrue(result.get(0).stats().hasActiveCampaign());
        assertFalse(result.get(1).stats().hasActiveCampaign());
        assertEquals(500L, result.get(0).stats().totalRaised());
    }

    @Test
    void delete_isRefusedWhileACampaignStillBelongsToTheProgram() {
        when(campaignService.existsByProgramId(PROGRAM_ID)).thenReturn(true);

        assertThrows(ProgramDeletionNotAllowedException.class, () -> service.delete(PROGRAM_ID));
        verify(programService, never()).delete(PROGRAM_ID);
    }

    @Test
    void delete_isRefusedWhileRecipientsStillBelongToTheProgram() {
        when(campaignService.existsByProgramId(PROGRAM_ID)).thenReturn(false);
        when(beneficiaryRepository.existsByProgramId(PROGRAM_ID)).thenReturn(true);

        assertThrows(ProgramDeletionNotAllowedException.class, () -> service.delete(PROGRAM_ID));
        verify(programService, never()).delete(PROGRAM_ID);
    }

    @Test
    void delete_isRefusedWhileAStatementStillReferencesTheProgram() {
        when(campaignService.existsByProgramId(PROGRAM_ID)).thenReturn(false);
        when(beneficiaryRepository.existsByProgramId(PROGRAM_ID)).thenReturn(false);
        when(statementService.existsByProgramId(PROGRAM_ID)).thenReturn(true);

        assertThrows(ProgramDeletionNotAllowedException.class, () -> service.delete(PROGRAM_ID));
        verify(programService, never()).delete(PROGRAM_ID);
    }

    @Test
    void delete_delegatesWhenNothingIsAttachedToTheProgram() {
        when(campaignService.existsByProgramId(PROGRAM_ID)).thenReturn(false);
        when(beneficiaryRepository.existsByProgramId(PROGRAM_ID)).thenReturn(false);
        when(statementService.existsByProgramId(PROGRAM_ID)).thenReturn(false);

        service.delete(PROGRAM_ID);

        verify(programService).delete(PROGRAM_ID);
    }
}
