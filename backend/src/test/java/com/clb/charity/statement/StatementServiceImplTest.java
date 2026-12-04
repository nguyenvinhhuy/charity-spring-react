package com.clb.charity.statement;

import com.clb.charity.campaign.dto.response.PublicCampaignStatsResponse;
import com.clb.charity.campaign.service.CampaignService;
import com.clb.charity.common.config.AppProperties;
import com.clb.charity.common.exception.CampaignNotFoundException;
import com.clb.charity.common.exception.InvalidFileException;
import com.clb.charity.common.exception.StatementNotFoundException;
import com.clb.charity.statement.domain.Statement;
import com.clb.charity.statement.dto.request.StatementRequest;
import com.clb.charity.statement.dto.response.StatementResponse;
import com.clb.charity.statement.dto.response.StatementSummaryResponse;
import com.clb.charity.statement.mapper.StatementMapper;
import com.clb.charity.statement.repository.StatementRepository;
import com.clb.charity.statement.service.impl.StatementServiceImpl;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.storage.service.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StatementServiceImplTest {

    private static final String CLOUD_NAME = "democloud";
    private static final String PDF_URL = "https://res.cloudinary.com/democloud/raw/upload/v1/clb-media/a.pdf";
    private static final String OTHER_PDF_URL = "https://res.cloudinary.com/democloud/raw/upload/v1/clb-media/b.pdf";
    private static final Long MEMBER_ID = 7L;

    @Mock
    private StatementRepository statementRepository;

    @Mock
    private StorageService storageService;

    @Mock
    private CampaignService campaignService;

    @Mock
    private ProgramService programService;

    private final StatementMapper statementMapper = Mappers.getMapper(StatementMapper.class);

    private StatementServiceImpl service;

    @BeforeEach
    void setUp() {
        service = newService(CLOUD_NAME);
    }

    private StatementServiceImpl newService(String cloudName) {
        AppProperties props = new AppProperties(null,
                new AppProperties.Cloudinary(cloudName, "key", "secret", "clb-media"), null, null, null, null);
        return new StatementServiceImpl(statementRepository, statementMapper, storageService, campaignService, programService, props);
    }

    private static StatementRequest request(String fileUrl, Long campaignId) {
        return new StatementRequest("Sao kê tháng 3", "March statement", 2026, 3, fileUrl, 1024L,
                "sao-ke.pdf", null, campaignId, 5L);
    }

    private static Statement statement(long id, String fileUrl) {
        Statement s = new Statement();
        s.setId(id);
        s.setTitle("Sao kê");
        s.setPeriodYear(2026);
        s.setPeriodMonth(3);
        s.setFileUrl(fileUrl);
        s.setCreatedAt(Instant.parse("2026-04-01T00:00:00Z"));
        s.setUpdatedAt(Instant.parse("2026-04-02T00:00:00Z"));
        return s;
    }

    @Test
    void list_passesFiltersAndDropsClientSort() {
        Pageable clientPageable = PageRequest.of(2, 5, Sort.by("title"));
        when(statementRepository.search(any(), any(), any(), any(), any()))
                .thenReturn(new PageImpl<>(List.of(statement(1, PDF_URL))));

        Page<StatementResponse> page = service.list(2026, 9L, 3L, 4L, clientPageable);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(statementRepository).search(eq(2026), eq(9L), eq(3L), eq(4L), captor.capture());
        assertEquals(2, captor.getValue().getPageNumber());
        assertEquals(5, captor.getValue().getPageSize());
        assertTrue(captor.getValue().getSort().isUnsorted());
        assertEquals(1, page.getTotalElements());
        assertEquals(PDF_URL, page.getContent().getFirst().fileUrl());
    }

    @Test
    void years_returnsRepositoryYears() {
        when(statementRepository.findDistinctYears()).thenReturn(List.of(2026, 2025));

        assertEquals(List.of(2026, 2025), service.years());
    }

    @Test
    void summary_combinesCountLatestPeriodAndTotalRaised() {
        Instant updated = Instant.parse("2026-04-02T00:00:00Z");
        when(statementRepository.findMostRecentPeriod(any())).thenReturn(List.of(statement(1, PDF_URL)));
        when(statementRepository.count()).thenReturn(4L);
        when(statementRepository.findLastUpdatedAt()).thenReturn(updated);
        when(campaignService.publicStats()).thenReturn(new PublicCampaignStatsResponse(12_000_000L, 30, 1, 2, 3));

        StatementSummaryResponse summary = service.summary();

        assertEquals(4L, summary.fileCount());
        assertEquals(2026, summary.latestPeriodYear());
        assertEquals(3, summary.latestPeriodMonth());
        assertEquals(updated, summary.lastUpdatedAt());
        assertEquals(12_000_000L, summary.totalRaised());
    }

    @Test
    void summary_withNoStatements_hasNullLatestPeriod() {
        when(statementRepository.findMostRecentPeriod(any())).thenReturn(List.of());
        when(statementRepository.count()).thenReturn(0L);
        when(campaignService.publicStats()).thenReturn(new PublicCampaignStatsResponse(0, 0, 0, 0, 0));

        StatementSummaryResponse summary = service.summary();

        assertEquals(0L, summary.fileCount());
        assertNull(summary.latestPeriodYear());
        assertNull(summary.latestPeriodMonth());
        assertNull(summary.lastUpdatedAt());
    }

    @Test
    void create_setsAuthorAndPersists() {
        when(statementRepository.save(any(Statement.class))).thenAnswer(inv -> {
            Statement saved = inv.getArgument(0);
            saved.setId(11L);
            saved.setCreatedAt(Instant.now());
            saved.setUpdatedAt(Instant.now());
            return saved;
        });

        StatementResponse created = service.create(request(PDF_URL, 3L), MEMBER_ID);

        ArgumentCaptor<Statement> captor = ArgumentCaptor.forClass(Statement.class);
        verify(statementRepository).save(captor.capture());
        assertEquals(MEMBER_ID, captor.getValue().getCreatedBy());
        verify(campaignService).getById(3L);
        assertEquals(11L, created.id());
        assertEquals(2026, created.periodYear());
        assertEquals(3, created.periodMonth());
        assertEquals(3L, created.campaignId());
        assertEquals(5L, created.postId());
        assertEquals("sao-ke.pdf", created.originalName());
    }

    @Test
    void create_withWholeYearPeriod_allowsNullMonth() {
        when(statementRepository.save(any(Statement.class))).thenAnswer(inv -> {
            Statement saved = inv.getArgument(0);
            saved.setId(12L);
            saved.setCreatedAt(Instant.now());
            saved.setUpdatedAt(Instant.now());
            return saved;
        });
        StatementRequest wholeYear = new StatementRequest("Sao kê 2025", null, 2025, null, PDF_URL, null, null,
                null, null, null);

        StatementResponse created = service.create(wholeYear, MEMBER_ID);

        assertNull(created.periodMonth());
        verify(campaignService, never()).getById(any());
    }

    @Test
    @SuppressWarnings("DataFlowIssue")
    void create_withUrlOutsideTheSystemCloudinaryRawArea_isRejected() {
        List<String> badUrls = List.of(
                "https://res.cloudinary.com/democloud/image/upload/v1/clb-media/a.pdf",
                "https://res.cloudinary.com/othercloud/raw/upload/v1/clb-media/a.pdf",
                "http://res.cloudinary.com/democloud/raw/upload/v1/clb-media/a.pdf",
                "https://evil.example.com/democloud/raw/upload/a.pdf",
                "https://res.cloudinary.com.evil.example.com/democloud/raw/upload/a.pdf",
                "https://res.cloudinary.com/democloud/raw/upload/a b.pdf");

        for (String url : badUrls) {
            assertThrows(InvalidFileException.class, () -> service.create(request(url, null), MEMBER_ID), url);
        }
        verify(statementRepository, never()).save(any());
    }

    @Test
    void create_withoutConfiguredCloudName_stillRequiresCloudinaryRawShape() {
        StatementServiceImpl unconfigured = newService("");
        when(statementRepository.save(any(Statement.class))).thenAnswer(inv -> {
            Statement saved = inv.getArgument(0);
            saved.setCreatedAt(Instant.now());
            saved.setUpdatedAt(Instant.now());
            return saved;
        });

        unconfigured.create(request("https://res.cloudinary.com/anycloud/raw/upload/v1/x.pdf", null), MEMBER_ID);

        assertThrows(InvalidFileException.class,
                () -> unconfigured.create(request("https://example.com/x.pdf", null), MEMBER_ID));
    }

    @Test
    void create_withUnknownCampaign_propagatesNotFoundAndDoesNotSave() {
        when(campaignService.getById(99L)).thenThrow(new CampaignNotFoundException("99"));

        assertThrows(CampaignNotFoundException.class, () -> service.create(request(PDF_URL, 99L), MEMBER_ID));
        verify(statementRepository, never()).save(any());
    }

    @Test
    void update_withNewFile_validatesSavesAndDeletesPreviousFile() {
        Statement existing = statement(1, PDF_URL);
        when(statementRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(statementRepository.save(any(Statement.class))).thenAnswer(inv -> inv.getArgument(0));

        StatementResponse updated = service.update(1L, request(OTHER_PDF_URL, null));

        assertEquals(OTHER_PDF_URL, updated.fileUrl());
        verify(storageService).deleteByUrl(PDF_URL);
    }

    @Test
    void update_withSameFile_skipsUrlValidationAndKeepsFile() {
        String legacyUrl = "https://thiennguyen.app/legacy-statement";
        Statement existing = statement(1, legacyUrl);
        when(statementRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(statementRepository.save(any(Statement.class))).thenAnswer(inv -> inv.getArgument(0));

        StatementResponse updated = service.update(1L, request(legacyUrl, null));

        assertEquals(legacyUrl, updated.fileUrl());
        assertEquals("Sao kê tháng 3", updated.title());
        verify(storageService, never()).deleteByUrl(anyString());
    }

    @Test
    void update_withInvalidNewUrl_isRejectedAndKeepsOldFile() {
        when(statementRepository.findById(1L)).thenReturn(Optional.of(statement(1, PDF_URL)));

        assertThrows(InvalidFileException.class, () -> service.update(1L, request("https://example.com/x.pdf", null)));
        verify(statementRepository, never()).save(any());
        verify(storageService, never()).deleteByUrl(anyString());
    }

    @Test
    void update_unknownId_throwsNotFound() {
        when(statementRepository.findById(5L)).thenReturn(Optional.empty());

        assertThrows(StatementNotFoundException.class, () -> service.update(5L, request(PDF_URL, null)));
    }

    @Test
    void delete_removesRowAndDeletesStoredFile() {
        Statement existing = statement(1, PDF_URL);
        when(statementRepository.findById(1L)).thenReturn(Optional.of(existing));

        service.delete(1L);

        verify(statementRepository).delete(existing);
        verify(storageService).deleteByUrl(PDF_URL);
    }

    @Test
    void delete_unknownId_throwsNotFoundAndTouchesNoFile() {
        when(statementRepository.findById(5L)).thenReturn(Optional.empty());

        assertThrows(StatementNotFoundException.class, () -> service.delete(5L));
        verify(storageService, never()).deleteByUrl(anyString());
    }
}
