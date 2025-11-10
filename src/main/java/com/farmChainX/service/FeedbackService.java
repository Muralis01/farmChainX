package com.farmChainX.service;

import com.farmChainX.dto.FeedbackRequest;
import com.farmChainX.model.Feedback;
import com.farmChainX.repo.FeedbackRepository;
import com.farmChainX.repo.ProductRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepo;
    private final ProductRepository productRepo;

    public FeedbackService(FeedbackRepository feedbackRepo, ProductRepository productRepo) {
        this.feedbackRepo = feedbackRepo;
        this.productRepo = productRepo;
    }

    public Feedback addFeedback(Long productId, Long consumerId, FeedbackRequest request) {

        // ✅ Check product exists
        productRepo.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        // ✅ Rating validation
        if (request.getRating() < 1 || request.getRating() > 5)
            throw new RuntimeException("Rating must be 1 to 5");

        // ✅ Restrict one feedback per consumer per product
        if (feedbackRepo.findByProductIdAndConsumerId(productId, consumerId).isPresent())
            throw new RuntimeException("You have already submitted feedback for this product");

        Feedback f = new Feedback();
        f.setProductId(productId);
        f.setConsumerId(consumerId);
        f.setRating(request.getRating());
        f.setComment(request.getComment());

        return feedbackRepo.save(f);
    }

    public List<Feedback> getFeedbackForProduct(Long productId) {
        return feedbackRepo.findByProductId(productId);
    }
}
