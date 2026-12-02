package gs_vision.service;

import gs_vision.dto.request.ClaimCreateRequest;
import gs_vision.dto.request.ClaimStatusUpdateRequest;
import gs_vision.model.Lot;
import gs_vision.model.ProductQrCode;
import gs_vision.model.WarrantyClaim;
import gs_vision.repository.LotRepository;
import gs_vision.repository.ProductQrRepository;
import gs_vision.repository.WarrantyClaimRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

@Slf4j
@Service
public class WarrantyClaimService {

    private final WarrantyClaimRepository claimRepository;
    private final LotRepository lotRepository;
    private final ProductQrRepository productQrRepository;
    private final WarrantyService warrantyService;
    private final ActivityLogService activityLogService;

    public WarrantyClaimService(WarrantyClaimRepository claimRepository,
                                LotRepository lotRepository,
                                ProductQrRepository productQrRepository,
                                WarrantyService warrantyService,
                                ActivityLogService activityLogService) {
        this.claimRepository = claimRepository;
        this.lotRepository = lotRepository;
        this.productQrRepository = productQrRepository;
        this.warrantyService = warrantyService;
        this.activityLogService = activityLogService;
    }

    public WarrantyClaim submitClaim(ClaimCreateRequest request, String performedBy)
            throws ExecutionException, InterruptedException {

        String lotId = request.getLotId();
        String lotNumber = "";
        String dealerId = "";
        String dealerName = "";
        String productId = "";
        String productName = "";
        String qrId = request.getQrId();
        String qrToken = request.getQrToken();
        int claimedQuantity = request.getClaimedQuantity() != null && request.getClaimedQuantity() > 0 ? request.getClaimedQuantity() : 1;

        // 1. If QR Code / Token is provided, validate individual product QR
        if ((qrToken != null && !qrToken.isBlank()) || (qrId != null && !qrId.isBlank())) {
            String token = qrToken != null && !qrToken.isBlank() ? qrToken.trim() : qrId.trim();
            if (token.contains("/scan/")) {
                token = token.substring(token.lastIndexOf("/scan/") + 6).split("\\?")[0].trim();
            }

            Optional<ProductQrCode> qrOpt = productQrRepository.findByQrToken(token);
            if (qrOpt.isEmpty()) {
                qrOpt = productQrRepository.findById(token);
            }

            if (qrOpt.isEmpty()) {
                // Support Lot-specific QRs generated upon dealer allocation
                Optional<Lot> directLotOpt = lotRepository.findByQrToken(token);
                if (directLotOpt.isEmpty()) {
                    directLotOpt = lotRepository.findByLotNumber(token);
                }
                if (directLotOpt.isPresent()) {
                    Lot directLot = directLotOpt.get();
                    String dynamicStatus = warrantyService.evaluateWarrantyStatus(
                            directLot.getWarrantyExpiryDate(), directLot.getWarrantyStatus());
                    if ("EXPIRED".equalsIgnoreCase(dynamicStatus)) {
                        throw new IllegalStateException("Warranty for Lot " + directLot.getLotNumber()
                                + " has expired on " + directLot.getWarrantyExpiryDate());
                    }
                    if ("VOID".equalsIgnoreCase(dynamicStatus)) {
                        throw new IllegalStateException("Warranty for Lot " + directLot.getLotNumber() + " is voided.");
                    }

                    lotId = directLot.getLotId();
                    lotNumber = directLot.getLotNumber();
                    dealerId = directLot.getDealerId();
                    dealerName = directLot.getDealerName();
                    productId = directLot.getProductId();
                    productName = directLot.getProductName() + " (" + directLot.getProductModel() + ")";
                    qrId = directLot.getLotNumber();
                    qrToken = directLot.getQrToken();
                } else {
                    throw new NoSuchElementException("Product QR code not found in inventory: " + token);
                }
            } else {
                ProductQrCode qr = qrOpt.get();
                qrId = qr.getQrId();
                qrToken = qr.getQrToken();

                if (qr.getAllocatedQuantity() == 0 && "UNALLOCATED".equalsIgnoreCase(qr.getStatus())) {
                    throw new IllegalStateException("Cannot lodge warranty claim: This product batch has not been allocated to a dealer yet (Status: UNALLOCATED).");
                }

                // Find linked lot allocation for this batch QR if not explicitly provided
                if (lotId == null || lotId.isBlank()) {
                    List<Lot> matchingLots = lotRepository.findAll();
                    for (Lot l : matchingLots) {
                        if (qr.getQrId().equalsIgnoreCase(l.getBatchQrId()) ||
                            (l.getQrIds() != null && l.getQrIds().contains(qr.getQrId())) ||
                            qr.getQrToken().equalsIgnoreCase(l.getBatchQrToken()) ||
                            qr.getQrToken().equalsIgnoreCase(l.getQrToken())) {
                            lotId = l.getLotId();
                            lotNumber = l.getLotNumber();
                            dealerId = l.getDealerId();
                            dealerName = l.getDealerName();
                            break;
                        }
                    }
                }

                String expiryDate = qr.getWarrantyExpiryDate() != null ? qr.getWarrantyExpiryDate() : LocalDate.now().plusYears(1).toString();
                String dynamicStatus = warrantyService.evaluateWarrantyStatus(expiryDate, qr.getWarrantyStatus());

                if ("EXPIRED".equalsIgnoreCase(dynamicStatus)) {
                    throw new IllegalStateException(String.format("Warranty for product %s (%s) expired on %s.",
                            qr.getQrId(), qr.getProductModel(), expiryDate));
                }
                if ("VOID".equalsIgnoreCase(dynamicStatus)) {
                    throw new IllegalStateException(String.format("Warranty for product %s has been voided.", qr.getQrId()));
                }

                // Check if an active unresolved claim exists for this exact QR code
                final String targetQrId = qrId;
                List<WarrantyClaim> existingClaims = claimRepository.findAll();
                boolean hasDuplicate = existingClaims.stream()
                        .anyMatch(c -> targetQrId.equalsIgnoreCase(c.getQrId()) &&
                                !"RESOLVED".equalsIgnoreCase(c.getStatus()) &&
                                !"REJECTED".equalsIgnoreCase(c.getStatus()));

                if (hasDuplicate) {
                    throw new IllegalStateException("An active warranty claim is already pending for this physical product (QR: " + qrId + ").");
                }

                lotId = qr.getLotId() != null ? qr.getLotId() : (lotId != null ? lotId : "LOT-INDIVIDUAL");
                lotNumber = qr.getLotNumber() != null ? qr.getLotNumber() : "Direct QR Allocation";
                dealerId = qr.getDealerId() != null ? qr.getDealerId() : "";
                dealerName = qr.getDealerName() != null ? qr.getDealerName() : "Authorized Dealer";
                productId = qr.getProductId();
                productName = qr.getProductName() + " (" + qr.getProductModel() + ")";
                claimedQuantity = 1; // Exactly 1 physical unit per individual QR claim
            }
        } else {
            // 2. Legacy fallback to Lot-based claim
            if (lotId == null || lotId.isBlank()) {
                throw new IllegalArgumentException("Either physical product QR code or Lot ID is required.");
            }

            final String queryLotId = lotId;
            Lot lot = lotRepository.findById(queryLotId)
                    .orElseThrow(() -> new NoSuchElementException("Lot not found with ID: " + queryLotId));

            String dynamicStatus = warrantyService.evaluateWarrantyStatus(lot.getWarrantyExpiryDate(), lot.getWarrantyStatus());
            if ("EXPIRED".equalsIgnoreCase(dynamicStatus)) {
                throw new IllegalStateException("Warranty for Lot " + lot.getLotNumber() + " has expired on " + lot.getWarrantyExpiryDate());
            }
            if ("VOID".equalsIgnoreCase(dynamicStatus)) {
                throw new IllegalStateException("Warranty for Lot " + lot.getLotNumber() + " is voided.");
            }

            if (claimedQuantity > lot.getQuantity()) {
                throw new IllegalArgumentException("Claimed quantity (" + claimedQuantity + ") exceeds total lot quantity (" + lot.getQuantity() + ").");
            }

            List<WarrantyClaim> existingClaims = claimRepository.findByLotId(lot.getLotId());
            int totalActiveClaimed = existingClaims.stream()
                    .filter(c -> !"REJECTED".equalsIgnoreCase(c.getStatus()))
                    .mapToInt(WarrantyClaim::getClaimedQuantity)
                    .sum();

            if (totalActiveClaimed + claimedQuantity > lot.getQuantity()) {
                throw new IllegalArgumentException("Cannot submit claim: Total active claims on this lot would be " +
                        (totalActiveClaimed + claimedQuantity) + ", exceeding lot quantity of " + lot.getQuantity() +
                        ". (Already claimed: " + totalActiveClaimed + ")");
            }

            lotNumber = lot.getLotNumber();
            dealerId = lot.getDealerId();
            dealerName = lot.getDealerName();
            productId = lot.getProductId();
            productName = lot.getProductName() + " (" + lot.getProductModel() + ")";
        }

        String claimId = "CLM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        LocalDate now = LocalDate.now(WarrantyService.DEFAULT_ZONE);
        String datePrefix = String.format("%04d%02d", now.getYear(), now.getMonthValue());
        long currentCount = claimRepository.count() + 1;
        String claimNumber = "GS-CLM-" + datePrefix + "-" + String.format("%04d", currentCount);

        WarrantyClaim claim = WarrantyClaim.builder()
                .claimId(claimId)
                .claimNumber(claimNumber)
                .qrId(qrId)
                .qrToken(qrToken)
                .lotId(lotId)
                .lotNumber(lotNumber)
                .dealerId(dealerId)
                .dealerName(dealerName)
                .productId(productId)
                .productName(productName)
                .claimedQuantity(claimedQuantity)
                .defectCategory(request.getDefectCategory())
                .issueDescription(request.getIssueDescription())
                .supportingImages(request.getSupportingImages() != null ? request.getSupportingImages() : Collections.emptyList())
                .contactPerson(request.getContactPerson())
                .contactPhone(request.getContactPhone())
                .contactEmail(request.getContactEmail())
                .status("SUBMITTED")
                .createdAt(Instant.now().toString())
                .updatedAt(Instant.now().toString())
                .build();

        WarrantyClaim saved = claimRepository.save(claim);

        activityLogService.log("CLAIM_SUBMITTED", "CLAIM", claimId, performedBy,
                String.format("Filed warranty claim %s for %d unit(s) on %s (%s)",
                        claimNumber, claimedQuantity, qrId != null ? "Product QR " + qrId : "Lot " + lotNumber, dealerName),
                Map.of("claimNumber", claimNumber, "quantity", claimedQuantity, "defect", request.getDefectCategory()));

        return saved;
    }

    public WarrantyClaim updateClaimStatus(String claimId, ClaimStatusUpdateRequest request, String performedBy)
            throws ExecutionException, InterruptedException {
        WarrantyClaim claim = getClaimById(claimId);
        String oldStatus = claim.getStatus();
        String newStatus = request.getStatus().toUpperCase();

        claim.setStatus(newStatus);
        if (request.getAdminRemarks() != null) {
            claim.setAdminRemarks(request.getAdminRemarks());
        }
        if (request.getRejectionReason() != null) {
            claim.setRejectionReason(request.getRejectionReason());
        }
        if ("RESOLVED".equalsIgnoreCase(newStatus) || "REJECTED".equalsIgnoreCase(newStatus)) {
            claim.setResolvedAt(Instant.now().toString());
        }
        claim.setUpdatedAt(Instant.now().toString());

        WarrantyClaim updated = claimRepository.save(claim);

        activityLogService.log("CLAIM_STATUS_UPDATED", "CLAIM", claimId, performedBy,
                "Updated claim " + claim.getClaimNumber() + " status from " + oldStatus + " to " + newStatus,
                Map.of("oldStatus", oldStatus, "newStatus", newStatus, "remarks", request.getAdminRemarks() != null ? request.getAdminRemarks() : ""));

        return updated;
    }

    public WarrantyClaim getClaimById(String claimId) throws ExecutionException, InterruptedException {
        return claimRepository.findById(claimId)
                .orElseThrow(() -> new NoSuchElementException("Claim not found with ID: " + claimId));
    }

    public List<WarrantyClaim> getClaimsForDealer(String dealerId) throws ExecutionException, InterruptedException {
        List<WarrantyClaim> claims = claimRepository.findByDealerId(dealerId);
        claims.sort((a, b) -> {
            if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });
        return claims;
    }

    public List<WarrantyClaim> getAllClaims(String status, String dealerId, String search) throws ExecutionException, InterruptedException {
        List<WarrantyClaim> all = claimRepository.findAll();

        return all.stream()
                .filter(c -> {
                    if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("ALL")) {
                        if (!status.equalsIgnoreCase(c.getStatus())) return false;
                    }
                    if (dealerId != null && !dealerId.isEmpty() && !dealerId.equalsIgnoreCase("ALL")) {
                        if (!dealerId.equals(c.getDealerId())) return false;
                    }
                    if (search != null && !search.trim().isEmpty()) {
                        String s = search.toLowerCase();
                        boolean matchNum = c.getClaimNumber() != null && c.getClaimNumber().toLowerCase().contains(s);
                        boolean matchLot = c.getLotNumber() != null && c.getLotNumber().toLowerCase().contains(s);
                        boolean matchDealer = c.getDealerName() != null && c.getDealerName().toLowerCase().contains(s);
                        boolean matchProd = c.getProductName() != null && c.getProductName().toLowerCase().contains(s);
                        boolean matchQr = c.getQrId() != null && c.getQrId().toLowerCase().contains(s);
                        return matchNum || matchLot || matchDealer || matchProd || matchQr;
                    }
                    return true;
                })
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .collect(Collectors.toList());
    }
}
