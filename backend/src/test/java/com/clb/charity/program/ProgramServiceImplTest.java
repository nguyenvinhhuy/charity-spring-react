package com.clb.charity.program;

import com.clb.charity.common.exception.BeneficiaryNotFoundException;
import com.clb.charity.common.exception.DuplicateSlugException;
import com.clb.charity.common.exception.ProgramNotFoundException;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.domain.Program;
import com.clb.charity.program.domain.ProgramBeneficiary;
import com.clb.charity.program.dto.request.BeneficiaryRequest;
import com.clb.charity.program.dto.request.ProgramRequest;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.ProgramRefResponse;
import com.clb.charity.program.dto.response.ProgramResponse;
import com.clb.charity.program.mapper.ProgramMapper;
import com.clb.charity.program.repository.ProgramBeneficiaryRepository;
import com.clb.charity.program.repository.ProgramRepository;
import com.clb.charity.program.service.impl.ProgramServiceImpl;
import com.clb.charity.storage.service.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProgramServiceImplTest {

    private static final Long PROGRAM_ID = 5L;
    private static final String OLD_THUMBNAIL = "https://res.cloudinary.com/demo/image/upload/v1/clb-media/old.jpg";
    private static final String NEW_THUMBNAIL = "https://res.cloudinary.com/demo/image/upload/v1/clb-media/new.jpg";

    @Mock
    private ProgramRepository programRepository;

    @Mock
    private ProgramBeneficiaryRepository beneficiaryRepository;

    @Mock
    private StorageService storageService;

    private final ProgramMapper programMapper = Mappers.getMapper(ProgramMapper.class);

    private ProgramServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new ProgramServiceImpl(programRepository, beneficiaryRepository, programMapper, storageService);
    }

    private ProgramRequest request(String name, String thumbnailUrl) {
        return new ProgramRequest(name, null, ProgramGroup.REGULAR, "graduation-cap", "summary", null,
                null, null, "1–2 lần/tháng", null, thumbnailUrl, 1, true);
    }

    private Program program(String thumbnailUrl, boolean active) {
        Program program = programMapper.toEntity(request("Học bổng Hương Sen", thumbnailUrl));
        program.setId(PROGRAM_ID);
        program.setSlug("hoc-bong-huong-sen");
        program.setActive(active);
        return program;
    }

    private BeneficiaryRequest beneficiaryRequest() {
        return new BeneficiaryRequest("Nguyễn Văn An", "Hải Châu", "Học bổng 2.000.000đ", 2_000_000L,
                LocalDate.of(2026, 3, 1), "ghi chú nội bộ", null);
    }

    private ProgramBeneficiary beneficiary(long programId) {
        ProgramBeneficiary beneficiary = programMapper.toBeneficiaryEntity(beneficiaryRequest());
        beneficiary.setId(9L);
        beneficiary.setProgramId(programId);
        return beneficiary;
    }

    @Test
    void create_derivesSlugFromName() {
        when(programRepository.existsBySlug("hoc-bong-huong-sen")).thenReturn(false);
        when(programRepository.save(any(Program.class))).thenAnswer(inv -> inv.getArgument(0));

        ProgramResponse result = service.create(request("Học bổng Hương Sen", null));

        assertEquals("hoc-bong-huong-sen", result.slug());
        assertEquals(ProgramGroup.REGULAR, result.programGroup());
    }

    @Test
    void create_throwsWhenSlugExists() {
        when(programRepository.existsBySlug("hoc-bong-huong-sen")).thenReturn(true);

        assertThrows(DuplicateSlugException.class, () -> service.create(request("Học bổng Hương Sen", null)));
        verify(programRepository, never()).save(any());
    }

    @Test
    void update_keepsSlugAndDeletesReplacedThumbnail() {
        when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program(OLD_THUMBNAIL, true)));
        when(programRepository.save(any(Program.class))).thenAnswer(inv -> inv.getArgument(0));

        ProgramResponse result = service.update(PROGRAM_ID, request("Tên mới", NEW_THUMBNAIL));

        assertEquals("hoc-bong-huong-sen", result.slug());
        assertEquals("Tên mới", result.name());
        verify(storageService).deleteByUrl(OLD_THUMBNAIL);
    }

    @Test
    void update_keepsThumbnailWhenUnchanged() {
        when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program(OLD_THUMBNAIL, true)));
        when(programRepository.save(any(Program.class))).thenAnswer(inv -> inv.getArgument(0));

        service.update(PROGRAM_ID, request("Tên mới", OLD_THUMBNAIL));

        verify(storageService, never()).deleteByUrl(any());
    }

    @Test
    void delete_removesProgramAndItsThumbnail() {
        Program program = program(OLD_THUMBNAIL, true);
        when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program));

        service.delete(PROGRAM_ID);

        verify(programRepository).delete(program);
        verify(storageService).deleteByUrl(OLD_THUMBNAIL);
    }

    @Test
    void getActiveBySlug_hidesInactivePrograms() {
        when(programRepository.findBySlug("hoc-bong-huong-sen")).thenReturn(Optional.of(program(null, false)));

        assertThrows(ProgramNotFoundException.class, () -> service.getActiveBySlug("hoc-bong-huong-sen"));
    }

    @Test
    void getRef_throwsWhenMissing() {
        when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.empty());

        assertThrows(ProgramNotFoundException.class, () -> service.getRef(PROGRAM_ID));
    }

    @Test
    void findRefs_returnsReferencesKeyedById() {
        when(programRepository.findAllById(Set.of(PROGRAM_ID))).thenReturn(List.of(program(null, true)));

        Map<Long, ProgramRefResponse> refs = service.findRefs(Set.of(PROGRAM_ID));

        assertEquals("hoc-bong-huong-sen", refs.get(PROGRAM_ID).slug());
    }

    @Test
    void findRefs_emptyInputSkipsTheQuery() {
        assertTrue(service.findRefs(Set.of()).isEmpty());
        verify(programRepository, never()).findAllById(any());
    }

    @Test
    void listPublicBeneficiaries_masksNameAndOmitsNote() {
        when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program(null, true)));
        when(beneficiaryRepository.findByProgram(eq(PROGRAM_ID), any()))
                .thenReturn(new PageImpl<>(List.of(beneficiary(PROGRAM_ID))));

        BeneficiaryPublicResponse row = service.listPublicBeneficiaries(PROGRAM_ID, PageRequest.of(0, 10))
                .getContent().getFirst();

        assertEquals("Nguyễn V. A.", row.displayName());
        assertFalse(row.toString().contains("Văn An"));
        assertFalse(row.toString().contains("ghi chú nội bộ"));
    }

    @Test
    void updateBeneficiary_rejectsABeneficiaryOfAnotherProgram() {
        when(beneficiaryRepository.findById(9L)).thenReturn(Optional.of(beneficiary(99L)));

        assertThrows(BeneficiaryNotFoundException.class,
                () -> service.updateBeneficiary(PROGRAM_ID, 9L, beneficiaryRequest()));
        verify(beneficiaryRepository, never()).save(any());
    }

    @Test
    void addBeneficiary_attachesTheProgramId() {
        when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program(null, true)));
        when(beneficiaryRepository.save(any(ProgramBeneficiary.class))).thenAnswer(inv -> inv.getArgument(0));

        var created = service.addBeneficiary(PROGRAM_ID, beneficiaryRequest());

        assertEquals(PROGRAM_ID, created.programId());
        assertEquals("Nguyễn Văn An", created.fullName());
    }
}
