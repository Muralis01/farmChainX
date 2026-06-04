package com.farmchainX.farmchainX.controller;

import java.io.IOException;
import java.net.URLConnection;
import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.farmchainX.farmchainX.model.Product;
import com.farmchainX.farmchainX.model.SupplyChainLog;
import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.FeedbackRepository;
import com.farmchainX.farmchainX.repository.ProductRepository;
import com.farmchainX.farmchainX.repository.RetailerProfileRepository;
import com.farmchainX.farmchainX.repository.SupplyChainLogRepository;
import com.farmchainX.farmchainX.repository.UserRepository;
import com.farmchainX.farmchainX.service.ProductService;
import com.farmchainX.farmchainX.service.S3StorageService;
import com.farmchainX.farmchainX.util.HashUtil;

@RestController
@RequestMapping("/api")
public class ProductController {

    private final ProductRepository productRepository;
    private final ProductService productService;
    private final UserRepository userRepository;
    private final SupplyChainLogRepository supplyChainLogRepository;
    private final FeedbackRepository feedbackRepository;
    private final S3StorageService s3StorageService;
    private final RetailerProfileRepository retailerProfileRepository;

    public ProductController(ProductService productService,
                             UserRepository userRepository,
                             ProductRepository productRepository,
                             SupplyChainLogRepository supplyChainLogRepository,
                             FeedbackRepository feedbackRepository,
                             S3StorageService s3StorageService,
                             RetailerProfileRepository retailerProfileRepository) {
        this.productService = productService;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.supplyChainLogRepository = supplyChainLogRepository;
        this.feedbackRepository = feedbackRepository;
        this.s3StorageService = s3StorageService;
        this.retailerProfileRepository = retailerProfileRepository;
    }

    @PostMapping("/products/upload")
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<?> uploadProduct(
            @RequestParam String cropName,
            @RequestParam String soilType,
            @RequestParam String pesticides,
            @RequestParam String harvestDate,
            @RequestParam(required = false) String expiryDate,
            @RequestParam String gpsLocation,
            @RequestParam("image") MultipartFile imageFile,
            Principal principal) throws IOException {

        try {
            if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));
            if (imageFile == null || imageFile.isEmpty()) return ResponseEntity.badRequest().body(Map.of("error", "Image is required"));

            String email = principal.getName();
            User farmer = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("Farmer not found"));

            String imagePath = s3StorageService.uploadProductImage(imageFile);

            LocalDate parsedDate = null;
            if (harvestDate != null && !harvestDate.isBlank()) {
                try {
                    parsedDate = LocalDate.parse(harvestDate, DateTimeFormatter.ISO_DATE);
                } catch (DateTimeParseException ex) {
                    String cleaned = harvestDate.replace(" ", "").replace("−", "-").replace("—", "-").replace("/", "-");
                    parsedDate = LocalDate.parse(cleaned, DateTimeFormatter.ofPattern("dd-MM-yyyy"));
                }
            }

            LocalDate parsedExpiryDate = parseDateParam(expiryDate);
            if (parsedDate != null && parsedDate.isAfter(LocalDate.now())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Harvest date cannot be in the future"));
            }
            if (parsedExpiryDate != null && parsedDate != null && parsedExpiryDate.isBefore(parsedDate)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Expiry date cannot be before harvest date"));
            }

            Product product = new Product();
            product.setCropName(cropName);
            product.setSoilType(soilType);
            product.setPesticides(pesticides);
            product.setHarvestDate(parsedDate);
            product.setExpiryDate(parsedExpiryDate);
            product.setGpsLocation(gpsLocation);
            product.setImagePath(imagePath);
            product.setFarmer(farmer);
            product.setQualityGrade(null);
            product.setConfidenceScore(null);

            Product saved = productService.saveProduct(product);
            saved.ensurePublicUuid();
            productRepository.save(saved);

            java.util.Map<String, Object> response = new java.util.HashMap<>();
            response.put("id", saved.getId());
            response.put("message", "Product uploaded successfully");
            response.put("expiryDate", saved.getExpiryDate());
            response.put("qualityGrade", saved.getQualityGrade());
            response.put("confidenceScore", saved.getConfidenceScore());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            String message = e.getMessage();

            if ((message == null || message.isBlank()) && e.getCause() != null) {
                message = e.getCause().getMessage();
            }

            if (message == null || message.isBlank()) {
                message = e.getClass().getSimpleName();
            }

            return ResponseEntity.badRequest().body(Map.of("error", "Upload failed: " + message));
        }
    }

    private LocalDate parseDateParam(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        try {
            return LocalDate.parse(value, DateTimeFormatter.ISO_DATE);
        } catch (DateTimeParseException ex) {
            String cleaned = value.replace(" ", "").replace("âˆ’", "-").replace("â€”", "-").replace("/", "-");
            return LocalDate.parse(cleaned, DateTimeFormatter.ofPattern("dd-MM-yyyy"));
        }
    }

    @PreAuthorize("hasRole('FARMER')")
    @GetMapping("/products/my")
    public ResponseEntity<?> getMyProducts(
            Principal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size,
            @RequestParam(defaultValue = "id,desc") String sort) {

        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));

        String email = principal.getName();
        User farmer = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Farmer not found"));

        String[] parts = sort.split(",", 2);
        String sortProp = parts[0];
        boolean asc = parts.length > 1 && "asc".equalsIgnoreCase(parts[1]);

        Pageable pageable = PageRequest.of(
                page,
                size,
                asc ? Sort.Direction.ASC : Sort.Direction.DESC,
                sortProp
        );

        var pageRes = productRepository.findByFarmerId(farmer.getId(), pageable);
        return ResponseEntity.ok(pageRes);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/products")
    public ResponseEntity<?> getAdminProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "id,desc") String sort) {

        String[] parts = sort.split(",", 2);
        String sortProp = parts[0];
        boolean asc = parts.length > 1 && "asc".equalsIgnoreCase(parts[1]);

        Pageable pageable = PageRequest.of(
                page,
                size,
                asc ? Sort.Direction.ASC : Sort.Direction.DESC,
                sortProp
        );

        return ResponseEntity.ok(productService.getAdminProductViews(pageable));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/products/{id}")
    public ResponseEntity<?> getAdminProductDetails(@PathVariable Long id) {
        Product product = productService.getProductById(id);
        Map<String, Object> data = new java.util.HashMap<>(productService.getPublicView(id));
        data.putAll(productService.toAdminProductView(product));
        return ResponseEntity.ok(data);
    }

    @PreAuthorize("hasAnyRole('FARMER','ADMIN')")
    @DeleteMapping("/products/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));

        try {
            productService.deleteProduct(id, principal.getName());
            return ResponseEntity.ok(Map.of("message", "Product deleted successfully"));
        } catch (RuntimeException ex) {
            String message = ex.getMessage() != null ? ex.getMessage() : "Product deletion failed";
            int status = message.contains("cannot be deleted") || message.contains("only your own")
                    ? 403
                    : 400;
            return ResponseEntity.status(status).body(Map.of("error", message));
        }
    }

    @PreAuthorize("hasAnyRole('FARMER','ADMIN')")
    @PostMapping("/products/{id}/qrcode")
    public ResponseEntity<?> generateProductQrCode(@PathVariable Long id, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));

        String email = principal.getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Product product = productService.getProductById(id);
        boolean isOwner = product.getFarmer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRoles().stream()
                .anyMatch(r -> "ROLE_ADMIN".equalsIgnoreCase(r.getName()));

        if (!isOwner && !isAdmin) {
            return ResponseEntity.status(403).body(Map.of("error", "You can only generate QR for your own products"));
        }

        String qrPath = productService.generateProductQr(id);
        String frontendBase = System.getenv("FRONTEND_URL");
        if (frontendBase == null || frontendBase.isBlank()) {
            frontendBase = "http://localhost:5173";
        }

        return ResponseEntity.ok(Map.of(
            "message", "QR Code generated successfully",
            "qrPath", qrPath,
            "verifyUrl", frontendBase + "/verify/" + product.getPublicUuid()
        ));
    }

    @GetMapping("/products/{id}/qrcode/download")
    public ResponseEntity<byte[]> downloadProductQR(@PathVariable Long id) {
        try {
            byte[] imageBytes = productService.getProductQRImage(id);
            return ResponseEntity.ok()
                    .header("Content-Type", "image/png")
                    .header("Content-Disposition", "inline; filename=product_" + id + ".png")
                    .body(imageBytes);
        } catch (RuntimeException ex) {
            return ResponseEntity.status(404).body(null);
        }
    }

    @GetMapping("/products/{id}/image")
    public ResponseEntity<byte[]> viewProductImage(@PathVariable Long id) {
        try {
            Product product = productService.getProductById(id);
            byte[] imageBytes = productService.getProductImage(id);
            String contentType = URLConnection.guessContentTypeFromName(product.getImagePath());
            if (contentType == null || contentType.isBlank()) {
                contentType = "image/jpeg";
            }

            return ResponseEntity.ok()
                    .header("Content-Type", contentType)
                    .header("Content-Disposition", "inline; filename=product_" + id)
                    .body(imageBytes);
        } catch (RuntimeException ex) {
            return ResponseEntity.status(404).body(null);
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN','RETAILER','DISTRIBUTOR')")
    @GetMapping("/products/filter")
    public List<Product> filterProducts(
            @RequestParam(required = false) String cropName,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return productService.filterProducts(cropName, endDate);
    }

    @GetMapping("/products/{id}/public")
    public Map<String, Object> getPublicView(@PathVariable Long id) {
        return productService.getPublicView(id);
    }

    @PreAuthorize("hasAnyRole('FARMER','ADMIN','DISTRIBUTOR','RETAILER')")
    @GetMapping("/products/{id}/details")
    public Map<String, Object> getAuthorizedView(@PathVariable Long id, Principal principal) {
        return productService.getAuthorizedView(id, principal != null ? principal.getName() : null);
    }

    @GetMapping("/products/by-uuid/{uuid}/public")
    public ResponseEntity<?> getPublicByUuid(@PathVariable String uuid) {
        return productRepository.findByPublicUuid(uuid)
                .map(p -> ResponseEntity.ok(productService.getPublicView(p.getId())))
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("error", "Product not found")));
    }

    @GetMapping("/verify/{uuid}")
    public ResponseEntity<?> verifyByUuid(@PathVariable("uuid") String uuid, Principal principal) {
        try {
            Map<String, Object> data = productService.getPublicViewByUuid(uuid);
            boolean canUpdate = false;
            if (principal != null) {
                User user = userRepository.findByEmail(principal.getName()).orElse(null);
                if (user != null) {
                    canUpdate = user.getRoles().stream().anyMatch(role ->
                        "ROLE_DISTRIBUTOR".equals(role.getName()) || "ROLE_RETAILER".equals(role.getName()));
                }
            }
            data.put("canUpdate", canUpdate);

            boolean canGiveFeedback = false;
            if (principal != null) {
                User user = userRepository.findByEmail(principal.getName()).orElse(null);
                if (user != null) {
                    boolean isConsumer = user.getRoles().stream()
                        .anyMatch(r -> "ROLE_CONSUMER".equals(r.getName()));
                    if (isConsumer) {
                        Long productId = null;
                        if (data.containsKey("productId") && data.get("productId") instanceof Number) {
                            productId = ((Number) data.get("productId")).longValue();
                        } else {
                            productId = productRepository.findByPublicUuid(uuid)
                                .map(p -> p.getId())
                                .orElse(null);
                        }

                        if (productId != null) {
                            boolean already = feedbackRepository.findByProductIdAndConsumerId(productId, user.getId()).isPresent();
                            canGiveFeedback = !already;
                        }
                    }
                }
            }
            data.put("canGiveFeedback", canGiveFeedback);

            return ResponseEntity.ok(data);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", "Product not found"));
        }
    }

    @PostMapping("/verify/{uuid}/track")
    @PreAuthorize("hasAnyRole('RETAILER','DISTRIBUTOR')")
    public ResponseEntity<?> addTrackingByUuid(
            @PathVariable("uuid") String uuid,
            @RequestBody Map<String, Object> body,
            Principal principal) {

        String location = (String) body.get("location");
        String note = Optional.ofNullable((String) body.get("note")).orElse("").trim();
        Object toUserObj = body.get("toUserId");
        Long toUserId = (toUserObj instanceof Number) ? ((Number) toUserObj).longValue() : null;

        if (location == null || location.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Location is required"));
        }

        User currentUser = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Product product = productRepository.findByPublicUuid(uuid)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        Long productId = product.getId();
        SupplyChainLog lastLog = supplyChainLogRepository
                .findTopByProductIdOrderByTimestampDesc(productId)
                .orElse(null);

        if (currentUser.hasRole("ROLE_DISTRIBUTOR")) {

            if (lastLog == null || (lastLog.getToUserId() == null && lastLog.getFromUserId() == null)) {
                SupplyChainLog pickupLog = new SupplyChainLog();
                pickupLog.setProductId(productId);
                pickupLog.setFromUserId(null);
                pickupLog.setToUserId(currentUser.getId());
                pickupLog.setLocation(location);
                pickupLog.setNotes(note.isBlank() ? "Distributor collected from farmer" : note);
                pickupLog.setCreatedBy(currentUser.getEmail());
                pickupLog.setConfirmed(true);
                pickupLog.setTimestamp(LocalDateTime.now());

                String prevHash = lastLog != null ? lastLog.getHash() : "";
                pickupLog.setPrevHash(prevHash);
                pickupLog.setHash(HashUtil.computeHash(pickupLog, prevHash));

                supplyChainLogRepository.save(pickupLog);
                return ResponseEntity.ok(Map.of("message", "You have successfully taken the product from the farmer"));
            }

            if (lastLog.getToUserId() != null && lastLog.getToUserId().equals(currentUser.getId()) && toUserId == null) {
                SupplyChainLog trackingLog = new SupplyChainLog();
                trackingLog.setProductId(productId);
                trackingLog.setFromUserId(currentUser.getId());
                trackingLog.setToUserId(currentUser.getId());
                trackingLog.setLocation(location);
                trackingLog.setNotes(note.isBlank() ? "Tracking update by distributor" : note);
                trackingLog.setCreatedBy(currentUser.getEmail());
                trackingLog.setConfirmed(true);
                trackingLog.setTimestamp(LocalDateTime.now());
                trackingLog.setPrevHash(lastLog.getHash());
                trackingLog.setHash(HashUtil.computeHash(trackingLog, lastLog.getHash()));
                supplyChainLogRepository.save(trackingLog);

                return ResponseEntity.ok(Map.of("message", "Tracking updated"));
            }

            if (toUserId != null && lastLog.getToUserId() != null && lastLog.getToUserId().equals(currentUser.getId()) && lastLog.isConfirmed()) {
                Optional<User> retailer = resolveRetailerUser(toUserId);
                if (retailer.isEmpty()) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Selected retailer account was not found"));
                }
                Long retailerUserId = retailer.get().getId();

                SupplyChainLog handover = new SupplyChainLog();
                handover.setProductId(productId);
                handover.setFromUserId(currentUser.getId());
                handover.setToUserId(retailerUserId);
                handover.setLocation(location);
                handover.setNotes(note.isBlank() ? "Handed over to retailer – awaiting confirmation" : note);
                handover.setCreatedBy(currentUser.getEmail());
                handover.setConfirmed(false);
                handover.setTimestamp(LocalDateTime.now());
                handover.setPrevHash(lastLog.getHash());
                handover.setHash(HashUtil.computeHash(handover, lastLog.getHash()));

                supplyChainLogRepository.save(handover);

                return ResponseEntity.ok(Map.of("message", "Product successfully handed over! Only the selected retailer will see it in Pending Receipts."));
            }
        }

        if (currentUser.hasRole("ROLE_RETAILER")) {
            if (lastLog == null || !lastLog.getToUserId().equals(currentUser.getId()) || lastLog.isConfirmed()) {
                return ResponseEntity.badRequest().body(Map.of("error", "No product pending for you to confirm"));
            }

            SupplyChainLog confirmLog = new SupplyChainLog();
            confirmLog.setProductId(productId);
            confirmLog.setFromUserId(lastLog.getFromUserId());
            confirmLog.setToUserId(currentUser.getId());
            confirmLog.setLocation(location);
            confirmLog.setNotes(note.isBlank() ? "Retailer confirmed receipt" : note);
            confirmLog.setCreatedBy(currentUser.getEmail());
            confirmLog.setConfirmed(true);
            confirmLog.setConfirmedAt(LocalDateTime.now());
            confirmLog.setConfirmedById(currentUser.getId());
            confirmLog.setTimestamp(LocalDateTime.now());
            confirmLog.setPrevHash(lastLog.getHash());
            confirmLog.setHash(HashUtil.computeHash(confirmLog, lastLog.getHash()));

            supplyChainLogRepository.save(confirmLog);

            return ResponseEntity.ok(Map.of("message", "Receipt confirmed successfully! Chain is now complete."));
        }

        return ResponseEntity.badRequest().body(Map.of("error", "Invalid action"));
    }

    private Optional<User> resolveRetailerUser(Long selectedId) {
        Optional<User> userById = userRepository.findById(selectedId)
                .filter(user -> user.hasRole("ROLE_RETAILER") || retailerProfileRepository.existsByUserId(user.getId()));
        if (userById.isPresent()) {
            return userById;
        }

        return retailerProfileRepository.findById(selectedId)
                .map(profile -> profile.getUser())
                .filter(user -> user != null && user.getId() != null);
    }
}
