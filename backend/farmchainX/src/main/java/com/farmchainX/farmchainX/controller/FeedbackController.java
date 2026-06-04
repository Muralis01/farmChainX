package com.farmchainX.farmchainX.controller;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.farmchainX.farmchainX.dto.FeedbackRequest;
import com.farmchainX.farmchainX.model.ConsumerProfile;
import com.farmchainX.farmchainX.model.Feedback;
import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.ConsumerProfileRepository;
import com.farmchainX.farmchainX.repository.UserRepository;
import com.farmchainX.farmchainX.service.FeedbackService;

@RestController
@RequestMapping("/api/products")
public class FeedbackController {

    private final FeedbackService feedbackService;
    private final UserRepository userRepository;
    private final ConsumerProfileRepository consumerProfileRepository;

    public FeedbackController(
            FeedbackService feedbackService,
            UserRepository userRepository,
            ConsumerProfileRepository consumerProfileRepository
    ) {
        this.feedbackService = feedbackService;
        this.userRepository = userRepository;
        this.consumerProfileRepository = consumerProfileRepository;
    }

    record FeedbackView(
            Long id,
            Long productId,
            Long consumerId,
            String consumerName,
            String consumerEmail,
            int rating,
            String comment,
            java.time.LocalDateTime createdAt
    ) {
        static FeedbackView from(Feedback feedback, ConsumerProfile consumerProfile) {
            User consumer = consumerProfile != null ? consumerProfile.getUser() : null;
            return new FeedbackView(
                    feedback.getId(),
                    feedback.getProductId(),
                    feedback.getConsumerId(),
                    consumer != null ? consumer.getName() : null,
                    consumer != null ? consumer.getEmail() : null,
                    feedback.getRating(),
                    feedback.getComment(),
                    feedback.getCreatedAt()
            );
        }
    }

    @PreAuthorize("hasRole('CONSUMER')")
    @PostMapping("/{id}/feedback")
    public ResponseEntity<?> addFeedback(@PathVariable Long id, @RequestBody FeedbackRequest feedback) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String email = auth.getName();

            Long consumerId = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"))
                    .getId();

            Feedback saved = feedbackService.addFeedback(id, consumerId, feedback);
            ConsumerProfile consumerProfile = consumerProfileRepository.findByUserIdWithUser(consumerId).orElse(null);
            return ResponseEntity.status(HttpStatus.CREATED).body(FeedbackView.from(saved, consumerProfile));
        } catch (RuntimeException re) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", re.getMessage()));
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("error", "Internal server error"));
        }
    }

    @GetMapping("/{id}/feedbacks")
    public ResponseEntity<?> getFeedbacks(@PathVariable Long id) {
        try {
            List<Feedback> feedbacks = feedbackService.getFeedbackForProduct(id);
            List<Long> consumerIds = feedbacks.stream()
                    .map(Feedback::getConsumerId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .toList();
            Map<Long, ConsumerProfile> consumerProfiles = consumerProfileRepository.findAllByUserIdInWithUser(consumerIds)
                    .stream()
                    .collect(Collectors.toMap(profile -> profile.getUser().getId(), profile -> profile));

            List<FeedbackView> response = feedbacks.stream()
                    .map(feedback -> FeedbackView.from(feedback, consumerProfiles.get(feedback.getConsumerId())))
                    .toList();

            return ResponseEntity.ok(response);
        } catch (RuntimeException re) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", re.getMessage()));
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("error", "Internal server error"));
        }
    }
}
