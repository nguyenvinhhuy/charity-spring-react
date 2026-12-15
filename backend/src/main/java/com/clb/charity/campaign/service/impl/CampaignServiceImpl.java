package com.clb.charity.campaign.service.impl;

import com.clb.charity.campaign.domain.Campaign;
import com.clb.charity.campaign.domain.CampaignCategory;
import com.clb.charity.campaign.domain.CampaignImage;
import com.clb.charity.campaign.domain.CampaignStatus;
import com.clb.charity.campaign.domain.Donation;
import com.clb.charity.campaign.dto.request.CampaignFilter;
import com.clb.charity.campaign.dto.request.CampaignImageRequest;
import com.clb.charity.campaign.dto.request.CreateCampaignRequest;
import com.clb.charity.campaign.dto.request.CreateDonationRequest;
import com.clb.charity.campaign.dto.request.ImportDonationItem;
import com.clb.charity.campaign.dto.request.ImportDonationsRequest;
import com.clb.charity.campaign.dto.request.UpdateCampaignRequest;
import com.clb.charity.campaign.dto.response.CampaignDetailResponse;
import com.clb.charity.campaign.dto.response.CampaignRegistrationContext;
import com.clb.charity.campaign.dto.response.CampaignStatsResponse;
import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.campaign.dto.response.DonationResponse;
import com.clb.charity.campaign.dto.response.DonorSummaryResponse;
import com.clb.charity.campaign.dto.response.ExistingDonationRefResponse;
import com.clb.charity.campaign.dto.response.ImportDonationsResponse;
import com.clb.charity.campaign.dto.response.ProgramCampaignStats;
import com.clb.charity.campaign.dto.response.PublicCampaignStatsResponse;
import com.clb.charity.campaign.mapper.CampaignMapper;
import com.clb.charity.campaign.mapper.DonationMapper;
import com.clb.charity.campaign.repository.CampaignRepository;
import com.clb.charity.campaign.repository.DonationRepository;
import com.clb.charity.campaign.service.CampaignDeletionGuard;
import com.clb.charity.campaign.service.CampaignService;
import com.clb.charity.common.exception.CampaignCapacityRequiredException;
import com.clb.charity.common.exception.CampaignDeletionNotAllowedException;
import com.clb.charity.common.exception.CampaignNotFoundException;
import com.clb.charity.common.exception.DonationNotFoundException;
import com.clb.charity.common.exception.DuplicateSlugException;
import com.clb.charity.common.exception.InvalidStatusTransitionException;
import com.clb.charity.common.model.CommentTargetType;
import com.clb.charity.common.model.Granularity;
import com.clb.charity.common.model.NotificationReferenceType;
import com.clb.charity.common.model.NotificationType;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.common.model.ReactionTargetType;
import com.clb.charity.common.util.SlugUtil;
import com.clb.charity.comment.service.CommentService;
import com.clb.charity.member.domain.Role;
import com.clb.charity.notification.service.NotificationService;
import com.clb.charity.program.dto.response.ProgramRefResponse;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.reaction.service.ReactionService;
import com.clb.charity.registration.service.RegistrationService;
import com.clb.charity.settings.dto.response.ClubSettingsResponse;
import com.clb.charity.settings.service.ClubSettingsService;
import com.clb.charity.storage.service.StorageService;
import com.clb.charity.vietqr.service.VietQrService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CampaignServiceImpl implements CampaignService {

    private static final int RECENT_LIMIT = 8;
    // Placeholder id for the unused program-ids query parameter when no group filter is requested.
    private static final long NO_PROGRAM_ID = -1L;

    private final CampaignRepository campaignRepository;
    private final DonationRepository donationRepository;
    private final CampaignMapper campaignMapper;
    private final DonationMapper donationMapper;
    private final VietQrService vietQrService;
    private final ReactionService reactionService;
    private final CommentService commentService;
    private final RegistrationService registrationService;
    private final ClubSettingsService clubSettingsService;
    private final NotificationService notificationService;
    private final StorageService storageService;
    private final ProgramService programService;
    private final List<CampaignDeletionGuard> deletionGuards;

    @Override
    public Page<CampaignSummaryResponse> list(CampaignFilter filter, Pageable pageable) {
        ProgramGroup group = filter.group();
        List<Long> groupProgramIds = group == null ? List.of(NO_PROGRAM_ID) : programService.activeIdsByGroup(group);
        if (groupProgramIds.isEmpty()) {
            return Page.empty(pageable);
        }
        Page<Campaign> page = campaignRepository.search(filter.status(), filter.category(), filter.search(),
                filter.programId(), group != null, groupProgramIds, filter.includeDraft(), pageable);
        Set<Long> programIds = page.stream().map(Campaign::getProgramId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, ProgramRefResponse> refs = programService.findRefs(programIds);
        return page.map(c -> campaignMapper.toSummary(c, c.getProgramId() == null ? null : refs.get(c.getProgramId())));
    }

    @Override
    public CampaignDetailResponse getBySlug(String slug) {
        return toDetail(loadBySlug(slug));
    }

    @Override
    public CampaignDetailResponse getById(Long id) {
        return toDetail(loadById(id));
    }

    @Override
    @Transactional
    public void recordView(Long id) {
        campaignRepository.incrementViewCount(id);
    }

    @Override
    @Transactional
    public CampaignDetailResponse create(CreateCampaignRequest request, Long createdBy, Role requesterRole) {
        validateCapacityPairing(request.capacity(), request.eventStartDate());
        validateProgramExists(request.programId());
        String slug = SlugUtil.slugify(request.title());
        if (campaignRepository.existsBySlug(slug)) {
            throw new DuplicateSlugException(slug);
        }
        Campaign campaign = campaignMapper.toEntity(request);
        campaign.setSlug(slug);
        campaign.setCreatedBy(createdBy);
        syncAlbum(campaign, request.images());
        if (requesterRole != Role.ADMIN) {
            // Only ADMIN may choose the bank account; everyone else gets the club's default.
            ClubSettingsResponse defaults = clubSettingsService.get();
            campaign.setBankAccountNo(defaults.bankAccountNo());
            campaign.setBankAccountName(defaults.bankAccountName());
        }
        return toDetail(campaignRepository.save(campaign));
    }

    @Override
    @Transactional
    public CampaignDetailResponse update(Long id, UpdateCampaignRequest request, Role requesterRole) {
        validateCapacityPairing(request.capacity(), request.eventStartDate());
        Campaign campaign = loadByIdForUpdate(id);
        if (!Objects.equals(campaign.getProgramId(), request.programId())) {
            validateProgramExists(request.programId());
        }
        String previousBankAccountNo = campaign.getBankAccountNo();
        String previousBankAccountName = campaign.getBankAccountName();
        Set<String> previousUrls = referencedUrls(campaign);
        campaignMapper.updateEntity(request, campaign);
        syncAlbum(campaign, request.images());
        if (requesterRole != Role.ADMIN) {
            // Only ADMIN may change the bank account; everyone else keeps the existing value.
            campaign.setBankAccountNo(previousBankAccountNo);
            campaign.setBankAccountName(previousBankAccountName);
        }
        Campaign saved = campaignRepository.save(campaign);
        // Only URLs the campaign no longer uses anywhere (thumbnail, album) are removed from storage.
        Set<String> removedUrls = new LinkedHashSet<>(previousUrls);
        removedUrls.removeAll(referencedUrls(saved));
        removedUrls.forEach(storageService::deleteByUrl);
        return toDetail(saved);
    }

    @Override
    @Transactional
    public CampaignDetailResponse changeStatus(Long id, CampaignStatus target) {
        Campaign campaign = loadByIdForUpdate(id);
        CampaignStatus current = campaign.getStatus();
        if (current == target) {
            return toDetail(campaign);
        }
        if (!current.canTransitionTo(target)) {
            throw new InvalidStatusTransitionException(current.name(), target.name());
        }
        campaign.setStatus(target);
        CampaignDetailResponse response = toDetail(campaignRepository.save(campaign));
        if (campaign.getCreatedBy() != null) {
            notificationService.notify(campaign.getCreatedBy(), NotificationType.CAMPAIGN_STATUS_CHANGED, null,
                    NotificationReferenceType.CAMPAIGN, campaign.getId(), campaign.getTitle(), target.name());
        }
        return response;
    }

    @Override
    @Transactional
    public CampaignDetailResponse updateProgress(Long id, long currentAmount, int donorCount) {
        Campaign campaign = loadByIdForUpdate(id);
        campaign.setCurrentAmount(currentAmount);
        campaign.setDonorCount(donorCount);
        return toDetail(campaignRepository.save(campaign));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Campaign campaign = loadByIdForUpdate(id);
        // A started campaign is only deletable once nothing real hangs off it, so no figures or sign-ups vanish.
        if (campaign.getStatus() != CampaignStatus.DRAFT) {
            if (donationRepository.existsByCampaignId(id)) {
                throw new CampaignDeletionNotAllowedException("This campaign is '" + campaign.getStatus().name()
                        + "' and still has donations; delete its donations first");
            }
            if (campaign.getCurrentAmount() > 0 || campaign.getDonorCount() > 0) {
                throw new CampaignDeletionNotAllowedException("This campaign is '" + campaign.getStatus().name()
                        + "' and still has a raised amount recorded; reset its progress to zero first");
            }
        }
        // Other features report what still references the campaign by id, so no cross-feature table is read here.
        for (CampaignDeletionGuard guard : deletionGuards) {
            guard.blockingReason(id).ifPresent(reason -> {
                throw new CampaignDeletionNotAllowedException(reason);
            });
        }
        reactionService.deleteAllForTarget(ReactionTargetType.CAMPAIGN, id);
        commentService.deleteAllForTarget(CommentTargetType.CAMPAIGN, id);
        registrationService.deleteAllForCampaign(id);
        campaignRepository.delete(campaign);
    }

    @Override
    public List<ProgramCampaignStats> statsByProgram() {
        return campaignRepository.totalsByProgram();
    }

    @Override
    public boolean existsByProgramId(Long programId) {
        return campaignRepository.existsByProgramId(programId);
    }

    @Override
    public Page<DonorSummaryResponse> listDonorsByProgram(Long programId, Pageable pageable) {
        List<Long> campaignIds = campaignRepository.findPublicIdsByProgramId(programId);
        if (campaignIds.isEmpty()) {
            return new PageImpl<>(List.of(), pageable, 0);
        }
        List<DonorSummaryResponse> donors = mergeDonors(donationRepository.findByCampaignIdIn(campaignIds));
        int from = (int) Math.min(pageable.getOffset(), donors.size());
        int to = Math.min(from + pageable.getPageSize(), donors.size());
        return new PageImpl<>(donors.subList(from, to), pageable, donors.size());
    }

    @Override
    public CampaignRegistrationContext getRegistrationContext(Long id) {
        Campaign campaign = loadById(id);
        return new CampaignRegistrationContext(
                campaign.getCapacity(), campaign.getEventStartDate(), campaign.getCreatedBy(), campaign.getTitle());
    }

    /**
     * Merges donations into one row per donor name, with every unnamed donation grouped into a single anonymous row.
     *
     * @param donations the donations to merge
     * @return the donor rows, largest total first
     */
    public static List<DonorSummaryResponse> mergeDonors(List<Donation> donations) {
        Map<String, List<Donation>> byDonor = donations.stream()
                .collect(Collectors.groupingBy(d -> donorKey(d.getDonorName())));
        return byDonor.entrySet().stream()
                .map(entry -> toDonorSummary(entry.getKey().isEmpty(), entry.getValue()))
                .sorted(Comparator.comparingLong(DonorSummaryResponse::totalAmount).reversed()
                        .thenComparing(DonorSummaryResponse::lastDonatedAt, Comparator.reverseOrder()))
                .toList();
    }

    /**
     * Normalizes a donor name into a grouping key, where the empty string stands for anonymous.
     *
     * @param donorName the recorded donor name, possibly null or blank
     * @return the lower-cased trimmed name, or an empty string for anonymous
     */
    private static String donorKey(@Nullable String donorName) {
        return donorName == null || donorName.isBlank() ? "" : donorName.strip().toLowerCase(Locale.ROOT);
    }

    /**
     * Builds one donor row from all the donations sharing a donor key.
     *
     * @param anonymous whether these donations carry no donor name
     * @param group the donations of one donor, non-empty
     * @return the donor row
     */
    private static DonorSummaryResponse toDonorSummary(boolean anonymous, List<Donation> group) {
        long total = group.stream().mapToLong(Donation::getAmount).sum();
        LocalDate last = group.stream().map(Donation::getDonatedAt).max(Comparator.naturalOrder()).orElseThrow();
        String name = anonymous ? null : Objects.requireNonNull(group.getFirst().getDonorName()).strip();
        return new DonorSummaryResponse(name, anonymous, total, group.size(), last);
    }

    /**
     * Maps a campaign to its detail response, resolving its program reference.
     *
     * @param campaign the campaign entity
     * @return the detail DTO
     */
    private CampaignDetailResponse toDetail(Campaign campaign) {
        Long programId = campaign.getProgramId();
        if (programId == null) {
            return campaignMapper.toDetail(campaign, null);
        }
        return campaignMapper.toDetail(campaign, programService.findRefs(Set.of(programId)).get(programId));
    }

    /**
     * Ensures the referenced program exists, throwing the program-not-found error otherwise.
     *
     * @param programId the program id, or null when the campaign has no program
     */
    private void validateProgramExists(@Nullable Long programId) {
        if (programId != null) {
            programService.getRef(programId);
        }
    }

    /**
     * Replaces the campaign's album with the requested photos in order, reusing existing rows that keep the same URL.
     *
     * @param campaign the campaign whose album is rewritten
     * @param requested the desired album, or null to leave the current album untouched
     */
    private void syncAlbum(Campaign campaign, @Nullable List<CampaignImageRequest> requested) {
        if (requested == null) {
            return;
        }
        Map<String, CampaignImage> existingByUrl = new HashMap<>();
        campaign.getImages().forEach(image -> existingByUrl.putIfAbsent(image.getUrl(), image));
        List<CampaignImage> ordered = new ArrayList<>(requested.size());
        for (int i = 0; i < requested.size(); i++) {
            CampaignImageRequest item = requested.get(i);
            CampaignImage image = existingByUrl.remove(item.url());
            if (image == null) {
                image = campaignMapper.toImageEntity(item);
                image.setCampaign(campaign);
            } else {
                image.setCaption(item.caption());
                image.setCaptionEn(item.captionEn());
                image.setAlt(item.alt());
            }
            image.setSortOrder(i);
            ordered.add(image);
        }
        campaign.getImages().clear();
        campaign.getImages().addAll(ordered);
    }

    /**
     * Collects every stored-media URL the campaign currently references (thumbnail and album).
     *
     * @param campaign the campaign to inspect
     * @return a mutable set of referenced URLs
     */
    private static Set<String> referencedUrls(Campaign campaign) {
        Set<String> urls = new LinkedHashSet<>();
        if (campaign.getThumbnailUrl() != null) {
            urls.add(campaign.getThumbnailUrl());
        }
        campaign.getImages().forEach(image -> urls.add(image.getUrl()));
        return urls;
    }

    /**
     * Enforces that capacity and eventStartDate are only ever set together, never one without the other.
     *
     * @param capacity the registration capacity, if any
     * @param eventStartDate the event start date, if any
     */
    private static void validateCapacityPairing(@Nullable Integer capacity, @Nullable LocalDate eventStartDate) {
        if ((capacity != null) != (eventStartDate != null)) {
            throw new CampaignCapacityRequiredException();
        }
    }

    @Override
    public byte[] generateQr(String slug, @Nullable Long amount) {
        Campaign campaign = loadBySlug(slug);
        return vietQrService.generateQr(
                campaign.getBankAccountNo(),
                campaign.getBankAccountName(),
                amount,
                campaign.getQrDescription());
    }

    @Override
    @Transactional
    public DonationResponse addDonation(Long campaignId, CreateDonationRequest request, @Nullable Long createdBy) {
        Campaign campaign = loadByIdForUpdate(campaignId);
        Donation donation = donationMapper.toEntity(request);
        donation.setCampaignId(campaignId);
        donation.setCreatedBy(createdBy);
        Donation saved = donationRepository.save(donation);
        campaign.setCurrentAmount(campaign.getCurrentAmount() + request.amount());
        campaign.setDonorCount(campaign.getDonorCount() + 1);
        campaignRepository.save(campaign);
        if (campaign.getCreatedBy() != null && !campaign.getCreatedBy().equals(createdBy)) {
            String donorName = request.donorName() != null && !request.donorName().isBlank()
                    ? request.donorName() : "Ẩn danh";
            notificationService.notify(campaign.getCreatedBy(), NotificationType.DONATION_RECEIVED, donorName,
                    NotificationReferenceType.CAMPAIGN, campaign.getId(), campaign.getTitle(), null);
        }
        return donationMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public ImportDonationsResponse importDonations(Long campaignId, ImportDonationsRequest request,
                                                   @Nullable Long createdBy) {
        Campaign campaign = loadByIdForUpdate(campaignId);
        List<String> refs = request.items().stream().map(ImportDonationItem::externalRef).toList();
        Set<String> seen = donationRepository.findBySourceAccountAndExternalRefIn(campaign.getBankAccountNo(), refs)
                .stream().map(Donation::getExternalRef).collect(Collectors.toCollection(HashSet::new));
        List<Donation> fresh = new ArrayList<>();
        for (ImportDonationItem item : request.items()) {
            // Set.add is false for a ref already stored or repeated earlier in this same batch.
            if (!seen.add(item.externalRef())) {
                continue;
            }
            Donation donation = new Donation();
            donation.setCampaignId(campaignId);
            donation.setAmount(item.amount());
            String name = item.donorName() == null ? null : item.donorName().trim();
            donation.setDonorName(name == null || name.isEmpty() ? null : name);
            donation.setDonatedAt(item.donatedAt());
            donation.setExternalRef(item.externalRef());
            donation.setSourceAccount(campaign.getBankAccountNo());
            donation.setCreatedBy(createdBy);
            fresh.add(donation);
        }
        long total = fresh.stream().mapToLong(Donation::getAmount).sum();
        if (fresh.isEmpty()) {
            return new ImportDonationsResponse(0, request.items().size(), 0);
        }
        donationRepository.saveAll(fresh);
        campaign.setCurrentAmount(campaign.getCurrentAmount() + total);
        campaign.setDonorCount(campaign.getDonorCount() + fresh.size());
        campaignRepository.save(campaign);
        if (campaign.getCreatedBy() != null && !campaign.getCreatedBy().equals(createdBy)) {
            notificationService.notify(campaign.getCreatedBy(), NotificationType.DONATIONS_IMPORTED, null,
                    NotificationReferenceType.CAMPAIGN, campaign.getId(), campaign.getTitle(),
                    String.valueOf(fresh.size()));
        }
        return new ImportDonationsResponse(fresh.size(), request.items().size() - fresh.size(), total);
    }

    @Override
    public List<ExistingDonationRefResponse> findExistingDonationRefs(Long campaignId, List<String> refs) {
        Campaign campaign = loadById(campaignId);
        List<Donation> found = donationRepository.findBySourceAccountAndExternalRefIn(campaign.getBankAccountNo(), refs);
        Map<Long, String> titles = campaignRepository
                .findAllById(found.stream().map(Donation::getCampaignId).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(Campaign::getId, Campaign::getTitle));
        return found.stream()
                .map(d -> new ExistingDonationRefResponse(d.getExternalRef(), d.getCampaignId(),
                        titles.getOrDefault(d.getCampaignId(), "")))
                .toList();
    }

    @Override
    @Transactional
    public void deleteDonation(Long campaignId, Long donationId) {
        Campaign campaign = loadByIdForUpdate(campaignId);
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new DonationNotFoundException(String.valueOf(donationId)));
        if (!donation.getCampaignId().equals(campaignId)) {
            throw new DonationNotFoundException(String.valueOf(donationId));
        }
        campaign.setCurrentAmount(Math.max(0, campaign.getCurrentAmount() - donation.getAmount()));
        campaign.setDonorCount(Math.max(0, campaign.getDonorCount() - 1));
        campaignRepository.save(campaign);
        donationRepository.delete(donation);
    }

    @Override
    public Page<DonationResponse> listDonations(Long campaignId, Pageable pageable) {
        return donationRepository.findByCampaignIdOrderByDonatedAtDescIdDesc(campaignId, pageable)
                .map(donationMapper::toResponse);
    }

    @Override
    public CampaignStatsResponse stats(Granularity granularity) {
        List<Campaign> campaigns = campaignRepository.findAll();
        Map<Long, String> titleById = new java.util.HashMap<>();
        long totalRaised = 0;
        int totalDonors = 0;
        Map<CampaignStatus, Long> statusCounts = new LinkedHashMap<>();
        Map<CampaignCategory, Long> categoryAmounts = new LinkedHashMap<>();
        for (Campaign c : campaigns) {
            titleById.put(c.getId(), c.getTitle());
            totalRaised += c.getCurrentAmount();
            totalDonors += c.getDonorCount();
            statusCounts.merge(c.getStatus(), 1L, Long::sum);
            categoryAmounts.merge(c.getCategory(), c.getCurrentAmount(), Long::sum);
        }

        List<CampaignStatsResponse.StatusCount> statusList = statusCounts.entrySet().stream()
                .map(e -> new CampaignStatsResponse.StatusCount(e.getKey(), e.getValue()))
                .toList();
        List<CampaignStatsResponse.CategoryAmount> categoryList = categoryAmounts.entrySet().stream()
                .map(e -> new CampaignStatsResponse.CategoryAmount(e.getKey(), e.getValue()))
                .toList();

        // Per-campaign progress, highest raised first (doubles as the "top campaigns" ranking).
        List<CampaignStatsResponse.CampaignProgressView> progress = campaigns.stream()
                .sorted(Comparator.comparingLong(Campaign::getCurrentAmount).reversed())
                .map(c -> new CampaignStatsResponse.CampaignProgressView(
                        c.getId(), c.getTitle(), c.getTitleEn(),
                        c.getCurrentAmount(), c.getTargetAmount(),
                        percentOf(c.getCurrentAmount(), c.getTargetAmount()), c.getStatus()))
                .toList();

        // Donation series bucketed by the requested granularity, chronological.
        Map<String, long[]> buckets = new java.util.TreeMap<>();
        for (Donation d : donationRepository.findAllByOrderByDonatedAtAsc()) {
            String key = periodKey(d.getDonatedAt(), granularity);
            long[] agg = buckets.computeIfAbsent(key, k -> new long[2]);
            agg[0] += d.getAmount();
            agg[1] += 1;
        }
        List<CampaignStatsResponse.DonationPoint> series = buckets.entrySet().stream()
                .map(e -> new CampaignStatsResponse.DonationPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        List<CampaignStatsResponse.CampaignActivityView> recentCampaigns = campaigns.stream()
                .sorted(Comparator.comparing(Campaign::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(RECENT_LIMIT)
                .map(c -> new CampaignStatsResponse.CampaignActivityView(
                        c.getId(), c.getTitle(), c.getCreatedBy(), c.getCreatedAt()))
                .toList();

        List<CampaignStatsResponse.DonationActivityView> recentDonations = donationRepository
                .findTop20ByOrderByCreatedAtDesc().stream()
                .map(d -> new CampaignStatsResponse.DonationActivityView(
                        d.getCampaignId(),
                        titleById.getOrDefault(d.getCampaignId(), ""),
                        d.getAmount(), d.getDonorName(), d.getCreatedBy(), d.getCreatedAt()))
                .toList();

        long active = statusCounts.getOrDefault(CampaignStatus.ACTIVE, 0L);
        long completed = statusCounts.getOrDefault(CampaignStatus.COMPLETED, 0L);
        return new CampaignStatsResponse(totalRaised, totalDonors, active, completed, campaigns.size(),
                statusList, categoryList, progress, series, recentCampaigns, recentDonations);
    }

    @Override
    public PublicCampaignStatsResponse publicStats() {
        long totalRaised = 0;
        int totalDonors = 0;
        long activeCount = 0;
        long completedCount = 0;
        List<Campaign> campaigns = campaignRepository.findAll();
        for (Campaign c : campaigns) {
            totalRaised += c.getCurrentAmount();
            totalDonors += c.getDonorCount();
            if (c.getStatus() == CampaignStatus.ACTIVE) {
                activeCount++;
            } else if (c.getStatus() == CampaignStatus.COMPLETED) {
                completedCount++;
            }
        }
        return new PublicCampaignStatsResponse(totalRaised, totalDonors, activeCount, completedCount, campaigns.size());
    }

    /**
     * Returns the integer percentage of current over target, capped at 100.
     *
     * @param current the amount raised so far
     * @param target the fundraising target
     * @return the capped percentage, or 0 when the target is not positive
     */
    private static int percentOf(long current, long target) {
        if (target <= 0) {
            return 0;
        }
        return (int) Math.min(100, Math.round(current * 100.0 / target));
    }

    /**
     * Builds the time-bucket key for a date at the requested granularity.
     *
     * @param date the date to bucket
     * @param granularity the bucket size
     * @return the bucket key
     */
    private static String periodKey(LocalDate date, Granularity granularity) {
        return switch (granularity) {
            case MONTH -> "%d-%02d".formatted(date.getYear(), date.getMonthValue());
            case QUARTER -> "%d-Q%d".formatted(date.getYear(), (date.getMonthValue() - 1) / 3 + 1);
            case YEAR -> String.valueOf(date.getYear());
        };
    }

    /**
     * Loads a campaign by id or throws when it is not found.
     *
     * @param id the campaign id
     * @return the campaign entity
     */
    private Campaign loadById(Long id) {
        return campaignRepository.findById(id)
                .orElseThrow(() -> new CampaignNotFoundException(String.valueOf(id)));
    }

    /**
     * Loads a campaign under a write lock, or throws when it is not found.
     *
     * @param id the campaign id
     * @return the locked campaign
     */
    private Campaign loadByIdForUpdate(Long id) {
        return campaignRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new CampaignNotFoundException(String.valueOf(id)));
    }

    /**
     * Loads a campaign by slug or throws when it is not found.
     *
     * @param slug the campaign slug
     * @return the campaign entity
     */
    private Campaign loadBySlug(String slug) {
        return campaignRepository.findBySlug(slug)
                .orElseThrow(() -> new CampaignNotFoundException(slug));
    }
}
