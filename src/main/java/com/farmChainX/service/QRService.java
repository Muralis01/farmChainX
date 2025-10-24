package com.farmChainX.service;

import com.farmChainX.model.Product;
import com.farmChainX.repo.ProductRepository;
import com.farmChainX.util.QRCodeGenerator;
import com.google.zxing.WriterException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.io.File;
import java.io.IOException;

@Service
public class QRService {

    private final ProductRepository productRepository;

    public QRService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public String generateProductQR(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

        String qrText = "https://farmchainx.com/products/" + product.getId();

        // ✅ Ensure directory exists
        String uploadDir = System.getProperty("user.dir") + File.separator + "uploads" + File.separator + "qrcodes";
        File folder = new File(uploadDir);
        if (!folder.exists()) folder.mkdirs();

        String qrPath = uploadDir + File.separator + "product_" + productId + ".png";

        try {
            QRCodeGenerator.generateQR(qrText, qrPath);
            product.setQrCodePath(qrPath);
            productRepository.save(product);
            return qrPath;
        } catch (WriterException | IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Error generating QR: " + e.getMessage());
        }
    }
}
