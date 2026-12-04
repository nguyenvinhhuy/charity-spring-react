package com.clb.charity.campaign;

import com.clb.charity.campaign.domain.Campaign;
import com.clb.charity.campaign.domain.CampaignImage;
import com.clb.charity.campaign.dto.request.CampaignImageRequest;
import com.clb.charity.campaign.dto.response.CampaignImageResponse;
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
import com.clb.charity.comment.service.CommentService;
import com.clb.charity.member.domain.Role;
import com.clb.charity.notification.service.NotificationService;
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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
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

    // Use the real generated MapStruct mappers so slug/status mapping is exercised.
    private final CampaignMapper campaignMapper = Mappers.getMapper(CampaignMapper.class);
    private final DonationMapper donationMapper = Mappers.getMapper(DonationMapper.class);

    private CampaignServiceImpl campaignService;

    @BeforeEach
    void setUp() {
        campaignService = new CampaignServiceImpl(
                campaignRepository, donationRepository, campaignMapper, donationMapper, vietQrService,
                reactionService, commentService, registrationService, clubSettingsService, notificationService,
                storageService);
    }

    private CreateCampaignRequest sampleRequest() {
        return new CreateCampaignRequest(
                "Áo ấm vùng cao", "summary", "<p>desc</p>",
                null, null, null,
                null, null,
                50_000_000L, "1234567890", "CLB Thiện Nguyện", "ung ho",
                null, CampaignCategory.CHILDREN, LocalDate.of(2026, 1, 1), null, null, null, null);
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
                CampaignCategory.CHILDREN, LocalDate.of(2026, 1, 1), null, null, null, null);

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
                CampaignCategory.CHILDREN, LocalDate.of(2026, 1, 1), null, null, null, null);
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
                null, CampaignCategory.CHILDREN, LocalDate.of(2026, 1, 1), null, null, null, null);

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
}
