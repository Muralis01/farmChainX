package com.farmchainX.farmchainX.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.farmchainX.farmchainX.model.Product;
import com.farmchainX.farmchainX.repository.FeedbackRepository;
import com.farmchainX.farmchainX.repository.ProductRepository;
import com.farmchainX.farmchainX.repository.SupplyChainLogRepository;

@Service
public class ExpiredProductCleanupService {

    private final ProductRepository productRepository;
    private final FeedbackRepository feedbackRepository;
    private final SupplyChainLogRepository supplyChainLogRepository;

    public ExpiredProductCleanupService(ProductRepository productRepository,
                                        FeedbackRepository feedbackRepository,
                                        SupplyChainLogRepository supplyChainLogRepository) {
        this.productRepository = productRepository;
        this.feedbackRepository = feedbackRepository;
        this.supplyChainLogRepository = supplyChainLogRepository;
    }

    @Scheduled(cron = "0 15 2 * * *")
    @Transactional
    public void removeExpiredProducts() {
        LocalDate today = LocalDate.now();
        List<Product> expiredProducts = productRepository.findByExpiryDateBefore(today);

        for (Product product : expiredProducts) {
            if (product.getId() == null) {
                continue;
            }

            feedbackRepository.deleteByProductId(product.getId());
            supplyChainLogRepository.deleteByProductId(product.getId());
            productRepository.delete(product);
        }
    }
}
