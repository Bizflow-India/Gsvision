package gs_vision.controller;

import gs_vision.dto.request.ProductCreateRequest;
import gs_vision.dto.response.ApiResponse;
import gs_vision.model.Product;
import gs_vision.security.UserPrincipal;
import gs_vision.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.ExecutionException;

@RestController
@RequestMapping("/api/admin/products")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminProductController {

    private final ProductService productService;

    public AdminProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Product>>> getAllProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String search)
            throws ExecutionException, InterruptedException {
        List<Product> products = productService.getAllProducts(category, active, search);
        return ResponseEntity.ok(ApiResponse.ok("Products retrieved successfully", products));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Product>> getProductById(@PathVariable String id)
            throws ExecutionException, InterruptedException {
        Product product = productService.getProductById(id);
        return ResponseEntity.ok(ApiResponse.ok("Product retrieved successfully", product));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Product>> createProduct(
            @Valid @RequestBody ProductCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Product created = productService.createProduct(request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Product created successfully", created));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Product>> updateProduct(
            @PathVariable String id,
            @Valid @RequestBody ProductCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Product updated = productService.updateProduct(id, request, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Product updated successfully", updated));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Product>> toggleStatus(
            @PathVariable String id,
            @RequestParam boolean active,
            @AuthenticationPrincipal UserPrincipal principal)
            throws ExecutionException, InterruptedException {
        String adminEmail = principal != null ? principal.getEmail() : "ADMIN";
        Product updated = productService.toggleProductStatus(id, active, adminEmail);
        return ResponseEntity.ok(ApiResponse.ok("Product status updated successfully", updated));
    }
}
