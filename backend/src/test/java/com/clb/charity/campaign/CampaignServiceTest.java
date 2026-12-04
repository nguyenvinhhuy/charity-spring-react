package com.clb.charity.campaign;

import com.clb.charity.campaign.domain.Campaign;
import com.clb.charity.campaign.domain.Donation;
import com.clb.charity.campaign.domain.CampaignImage;
import com.clb.charity.campaign.dto.request.CampaignImageRequest;
import com.clb.charity.campaign.dto.request.CampaignFilter;
import com.clb.charity.campaign.dto.response.CampaignImageResponse;
import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.campaign.dto.response.DonorSummaryResponse;
import com.clb.charity.campaign.domain.CampaignCategory;
import com.clb.charity.campaign.domain.CampaignStatus;
import com.clb.charity.campaign.dto.request.CreateCampaignRequest;
import com.clb.charity.campaign.dto.request.UpdateCampaignRequest;
import com.clb.charity.campaign.dto.response.CampaignDetailResponse;
import com.clb.charity.campaign.mapper.CampaignMapper;
import com.clb.charity.campaign.mapper.DonationMapper;
import com.clb.charity.campaign.repository.CampaignRepository;
import com.clb.charity.campaign.repository.DonationRepository;
import com.clb.charity.campaign.service.impl.CampaignServiceImpl;
import com.clb.charity.common.exception.CampaignDeletionNotAllowedException;
import com.clb.charity.common.exception.CampaignNotFoundException;
import com.clb.charity.common.exception.DuplicateSlugException;
import com.clb.charity.common.exception.InvalidStatusTransitionException;
import com.clb.charity.common.exception.ProgramNotFoundException;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.comment.service.CommentService;
import com.clb.charity.member.domain.Role;
import com.clb.charity.notification.service.NotificationService;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.reaction.service.ReactionService;
import com.clb.charity.registration.service.RegistrationService;
import com.clb.charity.settings.dto.response.ClubSettingsResponse;
import com.clb.charity.settings.service.ClubSettingsService;
import com.clb.charity.storage.service.StorageService;
import com.clb.charity.vietqr.service.VietQrService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CampaignServiceTest {

    @Mock
    private CampaignRepository campaignRepository;

    @Mock
    private DonationRepository donationRepository;

    @Mock
    private VietQrService vietQrService;

    @Mock
    private ReactionService reactionService;

    @Mock
    private CommentService commentService;

    @Mock
    private RegistrationService registrationService;

    @Mock
    private ClubSettingsService clubSettingsService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private StorageService storageService;

    @Mock
    private ProgramService programService;

    // Use the real generated MapStruct mappers so slug/status mapping is exercised.
    private final CampaignMapper campaignMapper = Mappers.getMapper(CampaignMapper.class);
    private final DonationMapper donationMapper = Mappers.getMapper(DonationMapper.class);

    private CampaignServiceImpl campaignService;

    @BeforeEach
    void setUp() {
        campaignService = new CampaignServiceImpl(
                campaignRepository, donationRepository, campaignMapper, donationMapper, vietQrService,
                reactionService, commentService, registrationService, clubSettingsService, notificationService,
                storageService, programService);
    }

    private CreateCampaignRequest sampleRequest() {
        return new CreateCampaignRequest(
                "Áo ấm vùng cao", "summary", "<p>desc</p>",
                null, null, null,
                null, null,
                50_000_000L, "1234567890", "CLB Thiện Nguyện", "ung ho",
                null, CampaignCategory.CHILDREN, null, LocalDate.of(2026, 1, 1), null, null, null, null);
    }

    private Campaign draftCampaign() {
        Campaign campaign = campaignMapper.toEntity(sampleRequest());
        campaign.setSlug("ao-am-vung-cao");
        campaign.setCreatedBy(1L);
        return campaign;
    }

    @Test
    void create_generatesSlugAndSaves() {
        when(campaignRepository.existsBySlug("ao-am-vung-cao")).thenReturn(false);
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        CampaignDetailResponse result = campaignService.create(sampleRequest(), 1L, Role.ADMIN);

        assertEquals("ao-am-vung-cao", result.slug());
        assertEquals(CampaignStatus.DRAFT, result.status());
        verify(campaignRepository).save(any(Campaign.class));
    }

    @Test
    void create_throwsWhenSlugExists() {
        when(campaignRepository.existsBySlug("ao-am-vung-cao")).thenReturn(true);

        assertThrows(DuplicateSlugException.class,
                () -> campaignService.create(sampleRequest(), 1L, Role.ADMIN));
        verify(campaignRepository, never()).save(any());
    }

    @Test
    void create_nonAdminIgnoresRequestedBankAccountAndUsesClubDefault() {
        when(campaignRepository.existsBySlug("ao-am-vung-cao")).thenReturn(false);
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));
        when(clubSettingsService.get()).thenReturn(new ClubSettingsResponse("9999999999", "CLB Default"));

        CampaignDetailResponse result = campaignService.create(sampleRequest(), 1L, Role.CONTRIBUTOR);

        assertEquals("9999999999", result.bankAccountNo());
        assertEquals("CLB Default", result.bankAccountName());
    }

    @Test
    void update_nonAdminKeepsExistingBankAccount() {
        Campaign campaign = draftCampaign();
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateCampaignRequest request = new UpdateCampaignRequest(
                "Áo ấm vùng cao", "summary", "<p>desc</p>",
                null, null, null,
                null, null,
                50_000_000L, "0000000000", "Hacker Account", "ung ho", null, null,
                CampaignCategory.CHILDREN, null, LocalDate.of(2026, 1, 1), null, null, null, null);

        CampaignDetailResponse result = campaignService.update(1L, request, Role.CONTRIBUTOR);

        assertEquals("1234567890", result.bankAccountNo());
        assertEquals("CLB Thiện Nguyện", result.bankAccountName());
        verify(clubSettingsService, never()).get();
    }

    private UpdateCampaignRequest updateRequestWith(String thumbnailUrl, List<CampaignImageRequest> images) {
        return new UpdateCampaignRequest(
                "Áo ấm vùng cao", "summary", "<p>desc</p>",
                null, null, null,
                thumbnailUrl, images,
                50_000_000L, "1234567890", "CLB Thiện Nguyện", "ung ho", null, null,
                CampaignCategory.CHILDREN, null, LocalDate.of(2026, 1, 1), null, null, null, null);
    }

    private static CampaignImage image(Campaign campaign, String url, int sortOrder) {
        CampaignImage image = new CampaignImage();
        image.setCampaign(campaign);
        image.setUrl(url);
        image.setSortOrder(sortOrder);
        return image;
    }

    @Test
    void create_persistsAlbumInRequestOrder() {
        when(campaignRepository.existsBySlug("ao-am-vung-cao")).thenReturn(false);
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));
        CreateCampaignRequest request = new CreateCampaignRequest(
                "Áo ấm vùng cao", "summary", "<p>desc</p>",
                null, null, null,
                null, List.of(new CampaignImageRequest("https://x/a.jpg", "Cap A", "Cap A en", "alt A"),
                        new CampaignImageRequest("https://x/b.jpg", null, null, null)),
                50_000_000L, "1234567890", "CLB Thiện Nguyện", "ung ho",
                null, CampaignCategory.CHILDREN, null, LocalDate.of(2026, 1, 1), null, null, null, null);

        CampaignDetailResponse result = campaignService.create(request, 1L, Role.ADMIN);

        assertEquals(2, result.images().size());
        assertEquals("https://x/a.jpg", result.images().get(0).url());
        assertEquals("Cap A", result.images().get(0).caption());
        assertEquals("Cap A en", result.images().get(0).captionEn());
        assertEquals("alt A", result.images().get(0).alt());
        assertEquals(0, result.images().get(0).sortOrder());
        assertEquals(1, result.images().get(1).sortOrder());
    }

    @Test
    void update_nullImagesLeavesAlbumUntouched() {
        Campaign campaign = draftCampaign();
        campaign.getImages().add(image(campaign, "https://x/a.jpg", 0));
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        CampaignDetailResponse result = campaignService.update(1L, updateRequestWith(null, null), Role.ADMIN);

        assertEquals(1, result.images().size());
        verify(storageService, never()).deleteByUrl(any());
    }

    @Test
    void update_diffsAlbumReordersKeepsAndDeletesDroppedImages() {
        Campaign campaign = draftCampaign();
        campaign.getImages().add(image(campaign, "https://x/a.jpg", 0));
        campaign.getImages().add(image(campaign, "https://x/b.jpg", 1));
        campaign.getImages().add(image(campaign, "https://x/c.jpg", 2));
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        CampaignDetailResponse result = campaignService.update(1L, updateRequestWith(null, List.of(
                new CampaignImageRequest("https://x/c.jpg", "new caption", null, null),
                new CampaignImageRequest("https://x/a.jpg", null, null, null),
                new CampaignImageRequest("https://x/d.jpg", null, null, null))), Role.ADMIN);

        assertEquals(List.of("https://x/c.jpg", "https://x/a.jpg", "https://x/d.jpg"),
                result.images().stream().map(CampaignImageResponse::url).toList());
        assertEquals("new caption", result.images().get(0).caption());
        assertEquals(List.of(0, 1, 2), result.images().stream().map(CampaignImageResponse::sortOrder).toList());
        verify(storageService).deleteByUrl("https://x/b.jpg");
        verify(storageService, never()).deleteByUrl("https://x/a.jpg");
        verify(storageService, never()).deleteByUrl("https://x/c.jpg");
    }

    @Test
    void update_doesNotDeleteOldThumbnailStillUsedInAlbum() {
        Campaign campaign = draftCampaign();
        campaign.setThumbnailUrl("https://x/cover.jpg");
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        campaignService.update(1L, updateRequestWith("https://x/new.jpg",
                List.of(new CampaignImageRequest("https://x/cover.jpg", null, null, null))), Role.ADMIN);

        verify(storageService, never()).deleteByUrl(any());
    }

    @Test
    void update_deletesReplacedThumbnail() {
        Campaign campaign = draftCampaign();
        campaign.setThumbnailUrl("https://x/old.jpg");
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        campaignService.update(1L, updateRequestWith("https://x/new.jpg", null), Role.ADMIN);

        verify(storageService).deleteByUrl("https://x/old.jpg");
    }

    @Test
    void getBySlug_throwsWhenMissing() {
        when(campaignRepository.findBySlug("missing")).thenReturn(Optional.empty());

        assertThrows(CampaignNotFoundException.class, () -> campaignService.getBySlug("missing"));
    }

    @Test
    void changeStatus_allowsDraftToActive() {
        Campaign campaign = draftCampaign();
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));
        when(campaignRepository.save(any(Campaign.class))).thenAnswer(inv -> inv.getArgument(0));

        CampaignDetailResponse result = campaignService.changeStatus(1L, CampaignStatus.ACTIVE);

        assertEquals(CampaignStatus.ACTIVE, result.status());
    }

    @Test
    void changeStatus_rejectsInvalidJump() {
        Campaign campaign = draftCampaign();
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));

        assertThrows(InvalidStatusTransitionException.class,
                () -> campaignService.changeStatus(1L, CampaignStatus.COMPLETED));
        verify(campaignRepository, never()).save(any());
    }

    @Test
    void delete_rejectsNonDraftCampaign() {
        Campaign campaign = draftCampaign();
        campaign.setStatus(CampaignStatus.ACTIVE);
        when(campaignRepository.findById(1L)).thenReturn(Optional.of(campaign));

        assertThrows(CampaignDeletionNotAllowedException.class, () -> campaignService.delete(1L));
        verify(campaignRepository, never()).delete(any());
    }

    @Test
    void mergeDonors_groupsByNameAndFoldsUnnamedGiftsIntoOneAnonymousRow() {
        List<Donation> donations = List.of(
                donation("Lan", 100L, LocalDate.of(2026, 1, 1)),
                donation(" lan ", 200L, LocalDate.of(2026, 2, 1)),
                donation(null, 50L, LocalDate.of(2026, 3, 1)),
                donation("   ", 70L, LocalDate.of(2026, 4, 1)),
                donation("Minh", 500L, LocalDate.of(2026, 1, 15)));

        List<DonorSummaryResponse> rows = CampaignServiceImpl.mergeDonors(donations);

        assertEquals(3, rows.size());
        assertEquals("Minh", rows.get(0).donorName());
        assertEquals(500L, rows.get(0).totalAmount());
        assertEquals("Lan", rows.get(1).donorName());
        assertEquals(300L, rows.get(1).totalAmount());
        assertEquals(2, rows.get(1).donationCount());
        assertEquals(LocalDate.of(2026, 2, 1), rows.get(1).lastDonatedAt());
        assertTrue(rows.get(2).anonymous());
        assertNull(rows.get(2).donorName());
        assertEquals(120L, rows.get(2).totalAmount());
    }

    @Test
    void list_withAGroupThatHasNoActiveProgramsReturnsAnEmptyPageWithoutQuerying() {
        when(programService.activeIdsByGroup(ProgramGroup.BUDDHIST)).thenReturn(List.of());
        CampaignFilter filter = new CampaignFilter(null, null, null, null, ProgramGroup.BUDDHIST, false);

        Page<CampaignSummaryResponse> page = campaignService.list(filter, PageRequest.of(0, 10));

        assertTrue(page.isEmpty());
        verify(campaignRepository, never())
                .search(any(), any(), any(), any(), anyBoolean(), any(), anyBoolean(), any());
    }

    @Test
    void create_rejectsAProgramThatDoesNotExist() {
        when(programService.getRef(3L)).thenThrow(new ProgramNotFoundException("3"));
        CreateCampaignRequest withProgram = new CreateCampaignRequest(
                "Áo ấm vùng cao", "summary", "<p>desc</p>",
                null, null, null,
                null, null,
                50_000_000L, "1234567890", "CLB Thiện Nguyện", "ung ho",
                null, CampaignCategory.CHILDREN, 3L, LocalDate.of(2026, 1, 1), null, null, null, null);

        assertThrows(ProgramNotFoundException.class, () -> campaignService.create(withProgram, 1L, Role.ADMIN));
        verify(campaignRepository, never()).save(any());
    }

    private static Donation donation(String donorName, long amount, LocalDate donatedAt) {
        Donation donation = new Donation();
        donation.setDonorName(donorName);
        donation.setAmount(amount);
        donation.setDonatedAt(donatedAt);
        return donation;
    }
}
