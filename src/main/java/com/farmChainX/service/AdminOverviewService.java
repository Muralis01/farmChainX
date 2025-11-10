package com.farmChainX.service;


import com.farmChainX.dto.AdminOverview;
import com.farmChainX.repo.FeedbackRepository;
import com.farmChainX.repo.ProductRepository;
import com.farmChainX.repo.SupplyChainLogRepository;
import com.farmChainX.repo.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class AdminOverviewService {

    private final UserRepository userRepo;
    private final ProductRepository productRepo;
    private final SupplyChainLogRepository supplyChainLogRepo;
    private final FeedbackRepository feedbackRepo;

    public AdminOverviewService(UserRepository userRepo,
                                ProductRepository productRepo,
                                SupplyChainLogRepository supplyChainLogRepo,
                                FeedbackRepository feedbackRepo) {
        this.userRepo = userRepo;
        this.productRepo = productRepo;
        this.supplyChainLogRepo = supplyChainLogRepo;
        this.feedbackRepo = feedbackRepo;
    }

    public AdminOverview getOverview() {
        return new AdminOverview(
                userRepo.count(),
                productRepo.count(),
                supplyChainLogRepo.count(),
                feedbackRepo.count());
    }

}

