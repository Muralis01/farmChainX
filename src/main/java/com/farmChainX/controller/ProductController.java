package com.farmChainX.controller;

import java.io.File;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

import com.farmChainX.model.Product;
import com.farmChainX.model.User;
import com.farmChainX.repo.UserRepository;
import com.farmChainX.service.ProductService;
import com.farmChainX.service.QRService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private static final Logger logger = LoggerFactory.getLogger(ProductController.class);


    private final ProductService productService;
    private final UserRepository userRepository;
    private final QRService qrService;

    public ProductController(ProductService productService, UserRepository userRepository,QRService qrService) {
        this.productService = productService;
        this.userRepository = userRepository;
        this.qrService = qrService;
    }

    @PostMapping("/upload")
    public Product uploadProduct(
            @RequestParam String cropName,
            @RequestParam String soilType,
            @RequestParam String pesticides,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate harvestDate,
            @RequestParam String gpsLocation,
            @RequestParam Long farmerId,
            @RequestParam("image") MultipartFile imageFile
    ) throws IOException {

        logger.info("🔥 [Controller] Entered /upload endpoint");

        if (imageFile.isEmpty()) {
            throw new RuntimeException("Image is required");
        }

        // ✅ Fixed upload directory path issue
        String uploadDir = System.getProperty("user.dir") + File.separator + "uploads";
        File folder = new File(uploadDir);
        if (!folder.exists()) folder.mkdirs();

        String imagePath = uploadDir + File.separator + System.currentTimeMillis() + "_" + imageFile.getOriginalFilename();
        imageFile.transferTo(new File(imagePath));

        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new RuntimeException("Farmer not found"));
        logger.info("🔥 [Controller] Farmer found: {}", farmer.getEmail());

        Product product = new Product();
        product.setCropName(cropName);
        product.setSoilType(soilType);
        product.setPesticides(pesticides);
        product.setHarvestDate(harvestDate);
        product.setGpsLocation(gpsLocation);
        product.setImagePath(imagePath);
        product.setQualityGrade("Pending");
        product.setConfidenceScore(0.0);
        product.setFarmer(farmer);

        Product saved = productService.saveProduct(product);
        logger.info("✅ [Controller] Product saved with ID: {}", saved.getId());

        return saved;
    }

    @GetMapping("/farmer/{farmerId}")
    public List<Product> getProductsByFarmer(@PathVariable Long farmerId) {
        return productService.getProductsByFarmerId(farmerId);
    }

    @GetMapping("/{productId}")
    public Product getProductById(@PathVariable Long productId) {
        return productService.getProductById(productId);
    }

    @GetMapping("/filter")
    public List<Product> filterProducts(
            @RequestParam(required = false) String cropName,
            @RequestParam(required = false) LocalDate endDate
    ) {
        return productService.filterProducts(cropName, endDate);
    }

    @PostMapping("/{id}/qrcode")
    public String generateProductQRCode(@PathVariable Long id) {
        return qrService.generateProductQR(id);
    }


}
