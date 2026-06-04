package com.farmchainX.farmchainX.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import com.farmchainX.farmchainX.model.Product;
import com.farmchainX.farmchainX.model.SupplyChainLog;
import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.FeedbackRepository;
import com.farmchainX.farmchainX.repository.ProductRepository;
import com.farmchainX.farmchainX.repository.SupplyChainLogRepository;
import com.farmchainX.farmchainX.repository.UserRepository;
import com.farmchainX.farmchainX.util.QrCodeGenerator;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final AiService aiService;
    private final SupplyChainLogRepository supplyChainLogRepository;
    private final S3StorageService s3StorageService;
    private final FeedbackRepository feedbackRepository;

    public ProductService(ProductRepository productRepository,
                          UserRepository userRepository,
                          AiService aiService,
                          SupplyChainLogRepository supplyChainLogRepository,
                          S3StorageService s3StorageService,
                          FeedbackRepository feedbackRepository) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.aiService = aiService;
        this.supplyChainLogRepository = supplyChainLogRepository;
        this.s3StorageService = s3StorageService;
        this.feedbackRepository = feedbackRepository;
    }

    @Transactional
    public Product saveProduct(Product product) {
        Product saved = productRepository.save(product);
        try {
            String path = saved.getImagePath();
            if (path == null || path.isBlank()) {
                throw new IllegalStateException("Image path missing for grading");
            }

            // ✅ Let AiService handle URL or local file. Do NOT pre-check with File.exists() here.
            Map<String, Object> aiResult = aiService.predictQuality(path);

            if (aiResult != null && aiResult.get("grade") != null && aiResult.get("confidence") != null) {
                saved.setQualityGrade(String.valueOf(aiResult.get("grade")));
                saved.setConfidenceScore(Double.parseDouble(aiResult.get("confidence").toString()));
                return productRepository.save(saved);
            } else {
                throw new IllegalStateException("AI returned empty result");
            }
        } catch (Exception e) {
            // Non-fatal: keep the product, leave grading as pending
            System.err.println("[AI Grading Error] " + e.getClass().getSimpleName() + ": " + e.getMessage());
            return saved;
        }
    }

    public List<Product> getProductsByFarmerId(Long farmerId) {
        userRepository.findById(farmerId).orElseThrow(() -> new RuntimeException("Farmer not found"));
        return productRepository.findByFarmerId(farmerId);
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id).orElseThrow(() -> new RuntimeException("Product not found"));
    }

    public List<Product> filterProducts(String cropName, LocalDate endDate) {
        return productRepository.filterProducts(cropName, endDate);
    }

    public Page<Map<String, Object>> getAdminProductViews(Pageable pageable) {
        return productRepository.findAll(pageable).map(this::toAdminProductView);
    }

    public Map<String, Object> toAdminProductView(Product product) {
        Map<String, Object> data = new HashMap<>();
        data.put("id", product.getId());
        data.put("cropName", product.getCropName());
        data.put("soilType", product.getSoilType());
        data.put("pesticides", product.getPesticides());
        data.put("harvestDate", product.getHarvestDate());
        data.put("expiryDate", product.getExpiryDate());
        data.put("gpsLocation", product.getGpsLocation());
        data.put("imagePath", product.getImagePath());
        data.put("qrCodePath", product.getQrCodePath());
        data.put("qualityGrade", product.getQualityGrade());
        data.put("confidenceScore", product.getConfidenceScore());
        data.put("publicUuid", product.getPublicUuid());
        data.put("inFarmerHand", isInFarmerHand(product.getId()));

        User farmer = product.getFarmer();
        if (farmer != null) {
            data.put("farmer", Map.of(
                    "id", farmer.getId(),
                    "name", farmer.getName() != null ? farmer.getName() : "",
                    "email", farmer.getEmail() != null ? farmer.getEmail() : ""
            ));
        } else {
            data.put("farmer", null);
        }

        return data;
    }

    public boolean isInFarmerHand(Long productId) {
        return !supplyChainLogRepository.existsByProductId(productId);
    }

    @Transactional
    public void deleteProduct(Long productId, String requesterEmail) {
        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new RuntimeException("Authentication required");
        }

        User requester = userRepository.findByEmail(requesterEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        boolean isAdmin = requester.hasRole("ROLE_ADMIN");
        boolean isOwner = product.getFarmer() != null
                && Objects.equals(product.getFarmer().getId(), requester.getId());

        if (!isAdmin) {
            if (!isOwner) {
                throw new RuntimeException("You can delete only your own products");
            }
            if (!isInFarmerHand(productId)) {
                throw new RuntimeException("This product is already in the supply chain and cannot be deleted by the farmer");
            }
        }

        feedbackRepository.deleteByProductId(productId);
        supplyChainLogRepository.deleteByProductId(productId);
        productRepository.delete(product);
    }

    public String generateProductQr(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        product.ensurePublicUuid();
        productRepository.save(product);
        String publicUuid = product.getPublicUuid();

        String frontendBase = System.getenv("FRONTEND_URL");
        if (frontendBase == null || frontendBase.isBlank()) {
            frontendBase = "http://localhost:4200";
        }

        String qrText = frontendBase + "/verify/" + publicUuid;
        try {
            String fileName = "qr_" + publicUuid + ".png";
            byte[] qrBytes = QrCodeGenerator.generateQRBytes(qrText);
            String qrUrl = s3StorageService.uploadQrCode(qrBytes, fileName);
            product.setQrCodePath(qrUrl);
            productRepository.save(product);
            return qrUrl;
        } catch (Exception e) {
            throw new RuntimeException("Error generating QR code: " + e.getMessage(), e);
        }
    }

    public byte[] getProductQRImage(Long productId) {
        Product product = productRepository.findById(productId).orElseThrow(() -> new RuntimeException("Product not found"));
        String qrPath = product.getQrCodePath();
        if (qrPath == null || qrPath.isEmpty()) throw new RuntimeException("QR code not generated yet for this product");
        return s3StorageService.downloadFileFromUrl(qrPath);
    }

    public byte[] getProductImage(Long productId) {
        Product product = productRepository.findById(productId).orElseThrow(() -> new RuntimeException("Product not found"));
        String imagePath = product.getImagePath();
        if (imagePath == null || imagePath.isBlank()) throw new RuntimeException("Image not found for this product");
        return s3StorageService.downloadFileFromUrl(imagePath);
    }

    public Map<String, Object> getPublicView(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        Map<String, Object> data = new HashMap<>();
        data.put("cropName", product.getCropName());
        data.put("soilType", product.getSoilType());
        data.put("pesticides", product.getPesticides());
        data.put("harvestDate", product.getHarvestDate());
        data.put("expiryDate", product.getExpiryDate());
        data.put("qualityGrade", product.getQualityGrade() != null ? product.getQualityGrade() : "Pending");
        data.put("confidence", product.getConfidenceScore() != null ? product.getConfidenceScore() : 0.0);
        data.put("imageUrl", product.getImagePath());
        data.put("gpsLocation", product.getGpsLocation());
        data.put("displayLocation", reverseToName(product.getGpsLocation()));
        data.put("productId", product.getId());
        data.put("publicUuid", product.getPublicUuid());
        data.put("qrCodePath", product.getQrCodePath());
        data.put("farmerName", product.getFarmer() != null ? product.getFarmer().getName() : null);

        List<SupplyChainLog> logs = supplyChainLogRepository.findByProductIdOrderByTimestampAsc(productId);
        List<Map<String, Object>> trackingHistory = logs.stream().map(log -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", log.getId());
            m.put("productId", log.getProductId());
            m.put("fromUserId", log.getFromUserId());
            m.put("toUserId", log.getToUserId());
            m.put("location", log.getLocation() != null && !log.getLocation().isBlank() ? log.getLocation() : "Farm Origin");
            m.put("notes", log.getNotes() != null && !log.getNotes().isBlank() ? log.getNotes() : "Product harvested and entered supply chain");
            m.put("timestamp", log.getTimestamp() != null ? log.getTimestamp() : LocalDateTime.now());
            m.put("createdBy", log.getCreatedBy() != null && !log.getCreatedBy().isBlank() ? log.getCreatedBy() : "Farmer");
            m.put("prevHash", log.getPrevHash());
            m.put("hash", log.getHash());
            m.put("confirmed", log.isConfirmed());
            m.put("confirmedAt", log.getConfirmedAt());
            m.put("confirmedById", log.getConfirmedById());
            m.put("rejected", log.isRejected());
            m.put("rejectReason", log.getRejectReason());
            return m;
        }).collect(Collectors.toList());

        if (trackingHistory.isEmpty()) {
            Map<String, Object> initial = new HashMap<>();
            initial.put("id", null);
            initial.put("productId", product.getId());
            initial.put("fromUserId", null);
            initial.put("toUserId", null);
            initial.put("location", "Farm Origin");
            initial.put("notes", "Product harvested and entered the FarmChainX blockchain");
            initial.put("timestamp", product.getHarvestDate() != null ? product.getHarvestDate().atStartOfDay() : LocalDateTime.now());
            initial.put("createdBy", "Farmer");
            initial.put("prevHash", "");
            initial.put("hash", "");
            initial.put("confirmed", false);
            initial.put("confirmedAt", null);
            initial.put("confirmedById", null);
            initial.put("rejected", false);
            initial.put("rejectReason", null);
            trackingHistory.add(initial);
        }

        data.put("trackingHistory", trackingHistory);
        return data;
    }

    public Map<String, Object> getPublicViewByUuid(String publicUuid) {
        Product product = productRepository.findByPublicUuid(publicUuid)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        return getPublicView(product.getId());
    }

    public SupplyChainLog addTrackingByUuid(String publicUuid, String notes, String location, String addedByUsername) {
        Product product = productRepository.findByPublicUuid(publicUuid)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        SupplyChainLog log = new SupplyChainLog();
        log.setProductId(product.getId());
        log.setNotes(notes);
        log.setLocation(location);
        log.setTimestamp(LocalDateTime.now());
        log.setFromUserId(null);
        log.setToUserId(null);
        log.setCreatedBy(addedByUsername != null ? addedByUsername : "Anonymous User");
        return supplyChainLogRepository.save(log);
    }

    public Map<String, Object> getAuthorizedView(Long productId, Object userPrincipal) {
        Map<String, Object> data = new HashMap<>(getPublicView(productId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        data.put("soilType", product.getSoilType());
        data.put("pesticides", product.getPesticides());
        data.put("expiryDate", product.getExpiryDate());
        data.put("canUpdateChain", false);
        data.put("requestedBy", "unknown");
        try {
            if (userPrincipal instanceof UserDetails ud) {
                data.put("requestedBy", ud.getUsername());
            } else if (userPrincipal instanceof String s) {
                data.put("requestedBy", s);
            }
        } catch (Exception ignored) {}
        return data;
    }

    private String reverseToName(String gps) {
        try {
            if (gps == null || !gps.contains(",")) return gps;
            String[] parts = gps.split(",");
            double lat = Double.parseDouble(parts[0].trim());
            double lon = Double.parseDouble(parts[1].trim());
            String url = "https://nominatim.openstreetmap.org/reverse?format=json&lat="
                    + URLEncoder.encode(String.valueOf(lat), StandardCharsets.UTF_8)
                    + "&lon=" + URLEncoder.encode(String.valueOf(lon), StandardCharsets.UTF_8)
                    + "&zoom=10&addressdetails=1";
            RestTemplate rest = new RestTemplate();
            Map<?, ?> response = rest.getForObject(url, Map.class);
            if (response == null) return gps;
            Object display = response.get("display_name");
            if (display == null) return gps;
            String[] tokens = display.toString().split(",");
            return tokens.length > 0 ? tokens[0].trim() : gps;
        } catch (Exception e) {
            return gps;
        }
    }
}
