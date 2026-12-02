package gs_vision.service;

import gs_vision.dto.request.ProductCreateRequest;
import gs_vision.model.Product;
import gs_vision.repository.ProductRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

@Slf4j
@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ActivityLogService activityLogService;

    public ProductService(ProductRepository productRepository, ActivityLogService activityLogService) {
        this.productRepository = productRepository;
        this.activityLogService = activityLogService;
    }

    public Product createProduct(ProductCreateRequest request, String performedBy) throws ExecutionException, InterruptedException {
        String productId = "PRD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String productCode = request.getProductCode();
        if (productCode == null || productCode.trim().isEmpty()) {
            productCode = "GS-PRD-" + String.format("%04d", productRepository.count() + 1);
        }

        Product product = Product.builder()
                .productId(productId)
                .productCode(productCode)
                .name(request.getName())
                .category(request.getCategory())
                .modelNumber(request.getModelNumber())
                .description(request.getDescription())
                .specifications(request.getSpecifications())
                .imageUrl(request.getImageUrl())
                .defaultWarrantyYears(request.getDefaultWarrantyYears() > 0 ? request.getDefaultWarrantyYears() : 1)
                .active(true)
                .totalLotsCreated(0)
                .totalUnitsSold(0)
                .createdAt(Instant.now().toString())
                .updatedAt(Instant.now().toString())
                .build();

        Product saved = productRepository.save(product);

        activityLogService.log("PRODUCT_CREATED", "PRODUCT", productId, performedBy,
                "Created product " + product.getName() + " (" + product.getModelNumber() + ")",
                Map.of("category", product.getCategory(), "model", product.getModelNumber()));

        return saved;
    }

    public Product updateProduct(String productId, ProductCreateRequest request, String performedBy) throws ExecutionException, InterruptedException {
        Product existing = getProductById(productId);

        existing.setName(request.getName());
        existing.setCategory(request.getCategory());
        existing.setModelNumber(request.getModelNumber());
        existing.setDescription(request.getDescription());
        existing.setSpecifications(request.getSpecifications());
        if (request.getImageUrl() != null && !request.getImageUrl().isEmpty()) {
            existing.setImageUrl(request.getImageUrl());
        }
        existing.setDefaultWarrantyYears(request.getDefaultWarrantyYears());
        existing.setUpdatedAt(Instant.now().toString());

        Product updated = productRepository.save(existing);

        activityLogService.log("PRODUCT_UPDATED", "PRODUCT", productId, performedBy,
                "Updated product " + updated.getName(), null);

        return updated;
    }

    public Product getProductById(String productId) throws ExecutionException, InterruptedException {
        return productRepository.findById(productId)
                .orElseThrow(() -> new NoSuchElementException("Product not found with ID: " + productId));
    }

    public Product toggleProductStatus(String productId, boolean active, String performedBy) throws ExecutionException, InterruptedException {
        Product product = getProductById(productId);
        product.setActive(active);
        product.setUpdatedAt(Instant.now().toString());
        Product updated = productRepository.save(product);

        activityLogService.log("PRODUCT_STATUS_CHANGED", "PRODUCT", productId, performedBy,
                "Changed product " + product.getName() + " status to " + (active ? "ACTIVE" : "INACTIVE"), null);

        return updated;
    }

    public List<Product> getAllProducts(String category, Boolean active, String search) throws ExecutionException, InterruptedException {
        List<Product> all = productRepository.findAll();

        return all.stream()
                .filter(p -> {
                    if (category != null && !category.isEmpty() && !category.equalsIgnoreCase("ALL")) {
                        if (!category.equalsIgnoreCase(p.getCategory())) return false;
                    }
                    if (active != null) {
                        if (p.isActive() != active) return false;
                    }
                    if (search != null && !search.trim().isEmpty()) {
                        String s = search.toLowerCase();
                        boolean matchName = p.getName() != null && p.getName().toLowerCase().contains(s);
                        boolean matchModel = p.getModelNumber() != null && p.getModelNumber().toLowerCase().contains(s);
                        boolean matchCode = p.getProductCode() != null && p.getProductCode().toLowerCase().contains(s);
                        return matchName || matchModel || matchCode;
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
