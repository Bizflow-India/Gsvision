package gs_vision.service;

import gs_vision.dto.request.DealerCreateRequest;
import gs_vision.model.Dealer;
import gs_vision.repository.DealerRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

@Slf4j
@Service
public class DealerService {

    private final DealerRepository dealerRepository;
    private final ActivityLogService activityLogService;

    public DealerService(DealerRepository dealerRepository,
                         ActivityLogService activityLogService) {
        this.dealerRepository = dealerRepository;
        this.activityLogService = activityLogService;
    }

    public Dealer createDealer(DealerCreateRequest request, String performedBy) throws ExecutionException, InterruptedException {
        // Validate unique email among dealers
        if (dealerRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("A dealer with this email already exists: " + request.getEmail());
        }

        String dealerId = "DLR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String dealerCode = request.getDealerCode();
        if (dealerCode == null || dealerCode.trim().isEmpty()) {
            dealerCode = "GS-DLR-" + String.format("%04d", dealerRepository.count() + 1);
        }

        Dealer dealer = Dealer.builder()
                .dealerId(dealerId)
                .dealerCode(dealerCode)
                .name(request.getName())
                .companyName(request.getCompanyName())
                .email(request.getEmail())
                .mobile(request.getMobile())
                .gstNumber(request.getGstNumber())
                .address(request.getAddress())
                .city(request.getCity())
                .state(request.getState())
                .pincode(request.getPincode())
                .accountStatus("ACTIVE")
                .totalLotsAllocated(0)
                .totalUnitsReceived(0)
                .createdAt(Instant.now().toString())
                .updatedAt(Instant.now().toString())
                .build();

        Dealer saved = dealerRepository.save(dealer);

        activityLogService.log("DEALER_CREATED", "DEALER", dealerId, performedBy,
                "Registered dealer " + dealer.getName() + " (" + dealer.getCompanyName() + ")",
                Map.of("dealerCode", dealerCode, "email", dealer.getEmail()));

        return saved;
    }

    public Dealer updateDealer(String dealerId, DealerCreateRequest request, String performedBy) throws ExecutionException, InterruptedException {
        Dealer existing = getDealerById(dealerId);

        existing.setName(request.getName());
        existing.setCompanyName(request.getCompanyName());
        existing.setEmail(request.getEmail());
        existing.setMobile(request.getMobile());
        existing.setGstNumber(request.getGstNumber());
        existing.setAddress(request.getAddress());
        existing.setCity(request.getCity());
        existing.setState(request.getState());
        existing.setPincode(request.getPincode());
        existing.setUpdatedAt(Instant.now().toString());

        Dealer updated = dealerRepository.save(existing);

        activityLogService.log("DEALER_UPDATED", "DEALER", dealerId, performedBy,
                "Updated details for dealer " + updated.getName(), null);

        return updated;
    }

    public Dealer getDealerById(String dealerId) throws ExecutionException, InterruptedException {
        return dealerRepository.findById(dealerId)
                .orElseThrow(() -> new NoSuchElementException("Dealer not found with ID: " + dealerId));
    }

    public Dealer toggleDealerStatus(String dealerId, boolean active, String performedBy) throws ExecutionException, InterruptedException {
        Dealer dealer = getDealerById(dealerId);
        String newStatus = active ? "ACTIVE" : "INACTIVE";
        dealer.setAccountStatus(newStatus);
        dealer.setUpdatedAt(Instant.now().toString());
        Dealer updated = dealerRepository.save(dealer);

        activityLogService.log("DEALER_STATUS_CHANGED", "DEALER", dealerId, performedBy,
                "Changed dealer " + dealer.getName() + " status to " + newStatus,
                Map.of("status", newStatus));

        return updated;
    }

    public List<Dealer> getAllDealers(String search, String status) throws ExecutionException, InterruptedException {
        List<Dealer> all = dealerRepository.findAll();

        return all.stream()
                .filter(d -> {
                    if (status != null && !status.isEmpty() && !status.equalsIgnoreCase("ALL")) {
                        if (!status.equalsIgnoreCase(d.getAccountStatus())) return false;
                    }
                    if (search != null && !search.trim().isEmpty()) {
                        String s = search.toLowerCase();
                        boolean matchesName = d.getName() != null && d.getName().toLowerCase().contains(s);
                        boolean matchesCompany = d.getCompanyName() != null && d.getCompanyName().toLowerCase().contains(s);
                        boolean matchesEmail = d.getEmail() != null && d.getEmail().toLowerCase().contains(s);
                        boolean matchesPhone = d.getMobile() != null && d.getMobile().contains(s);
                        boolean matchesCode = d.getDealerCode() != null && d.getDealerCode().toLowerCase().contains(s);
                        return matchesName || matchesCompany || matchesEmail || matchesPhone || matchesCode;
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
