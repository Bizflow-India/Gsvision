package gs_vision.service;

import com.opencsv.CSVWriter;
import gs_vision.model.Dealer;
import gs_vision.model.Lot;
import gs_vision.model.WarrantyClaim;
import gs_vision.repository.DealerRepository;
import gs_vision.repository.LotRepository;
import gs_vision.repository.WarrantyClaimRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.StringWriter;
import java.util.List;
import java.util.concurrent.ExecutionException;

@Slf4j
@Service
public class ReportService {

    private final LotRepository lotRepository;
    private final DealerRepository dealerRepository;
    private final WarrantyClaimRepository claimRepository;
    private final WarrantyService warrantyService;

    public ReportService(LotRepository lotRepository,
                         DealerRepository dealerRepository,
                         WarrantyClaimRepository claimRepository,
                         WarrantyService warrantyService) {
        this.lotRepository = lotRepository;
        this.dealerRepository = dealerRepository;
        this.claimRepository = claimRepository;
        this.warrantyService = warrantyService;
    }

    public byte[] exportLotsCsv() throws ExecutionException, InterruptedException {
        List<Lot> lots = lotRepository.findAll();
        int thresholdDays = warrantyService.getExpiringSoonThresholdDays();
        StringWriter sw = new StringWriter();
        try (CSVWriter writer = new CSVWriter(sw)) {
            writer.writeNext(new String[]{
                    "Lot Number", "Product Name", "Product Model", "Dealer Name",
                    "Quantity", "Sale Date", "Warranty Duration (Yrs)",
                    "Warranty Start Date", "Warranty Expiry Date", "Warranty Status", "Invoice Number"
            });

            for (Lot l : lots) {
                String dynamicStatus = warrantyService.evaluateWarrantyStatus(
                        l.getWarrantyExpiryDate(), l.getWarrantyStatus(), thresholdDays);
                writer.writeNext(new String[]{
                        l.getLotNumber(),
                        l.getProductName(),
                        l.getProductModel(),
                        l.getDealerName(),
                        String.valueOf(l.getQuantity()),
                        l.getSaleDate(),
                        String.valueOf(l.getWarrantyDurationYears()),
                        l.getWarrantyStartDate(),
                        l.getWarrantyExpiryDate(),
                        dynamicStatus,
                        l.getInvoiceNumber() != null ? l.getInvoiceNumber() : ""
                });
            }
        } catch (Exception e) {
            log.error("CSV generation failed: {}", e.getMessage());
        }
        return sw.toString().getBytes();
    }

    public byte[] exportDealersCsv() throws ExecutionException, InterruptedException {
        List<Dealer> dealers = dealerRepository.findAll();
        StringWriter sw = new StringWriter();
        try (CSVWriter writer = new CSVWriter(sw)) {
            writer.writeNext(new String[]{
                    "Dealer Code", "Dealer Name", "Company Name", "Email", "Mobile",
                    "GST Number", "City", "State", "Account Status", "Total Lots Allocated", "Total Units Received"
            });

            for (Dealer d : dealers) {
                writer.writeNext(new String[]{
                        d.getDealerCode(),
                        d.getName(),
                        d.getCompanyName(),
                        d.getEmail(),
                        d.getMobile(),
                        d.getGstNumber() != null ? d.getGstNumber() : "",
                        d.getCity() != null ? d.getCity() : "",
                        d.getState() != null ? d.getState() : "",
                        d.getAccountStatus(),
                        String.valueOf(d.getTotalLotsAllocated()),
                        String.valueOf(d.getTotalUnitsReceived())
                });
            }
        } catch (Exception e) {
            log.error("CSV generation failed: {}", e.getMessage());
        }
        return sw.toString().getBytes();
    }

    public byte[] exportClaimsCsv() throws ExecutionException, InterruptedException {
        List<WarrantyClaim> claims = claimRepository.findAll();
        StringWriter sw = new StringWriter();
        try (CSVWriter writer = new CSVWriter(sw)) {
            writer.writeNext(new String[]{
                    "Claim Number", "Lot Number", "Dealer Name", "Product Name",
                    "Claimed Quantity", "Defect Category", "Issue Description", "Status",
                    "Contact Person", "Contact Phone", "Created Date", "Resolved Date"
            });

            for (WarrantyClaim c : claims) {
                writer.writeNext(new String[]{
                        c.getClaimNumber(),
                        c.getLotNumber(),
                        c.getDealerName(),
                        c.getProductName(),
                        String.valueOf(c.getClaimedQuantity()),
                        c.getDefectCategory(),
                        c.getIssueDescription(),
                        c.getStatus(),
                        c.getContactPerson() != null ? c.getContactPerson() : "",
                        c.getContactPhone() != null ? c.getContactPhone() : "",
                        c.getCreatedAt() != null ? c.getCreatedAt() : "",
                        c.getResolvedAt() != null ? c.getResolvedAt() : ""
                });
            }
        } catch (Exception e) {
            log.error("CSV generation failed: {}", e.getMessage());
        }
        return sw.toString().getBytes();
    }
}
