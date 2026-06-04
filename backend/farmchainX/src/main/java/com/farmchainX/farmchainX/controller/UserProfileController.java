package com.farmchainX.farmchainX.controller;

import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserProfileController {

    private final UserRepository userRepository;

    record ProfileView(
            Long id,
            String name,
            String email,
            String phoneNumber,
            String address,
            String city,
            String state,
            String pincode,
            List<String> roles
    ) {
        static ProfileView from(User user) {
            return new ProfileView(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPhoneNumber(),
                    user.getAddress(),
                    user.getCity(),
                    user.getState(),
                    user.getPincode(),
                    user.getRoleNames()
            );
        }
    }

    record UpdateProfileRequest(
            String name,
            String phoneNumber,
            String address,
            String city,
            String state,
            String pincode
    ) {}

    public UserProfileController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ProfileView getMe(Principal principal) {
        User user = getCurrentUser(principal);
        return ProfileView.from(user);
    }

    @PutMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> updateMe(@RequestBody UpdateProfileRequest request, Principal principal) {
        User user = getCurrentUser(principal);
        String nextName = request.name() == null ? "" : request.name().trim();

        if (nextName.length() < 2) {
            return ResponseEntity.badRequest().body(Map.of("error", "Name must be at least 2 characters"));
        }

        if (nextName.length() > 80) {
            return ResponseEntity.badRequest().body(Map.of("error", "Name must be 80 characters or less"));
        }

        user.setName(nextName);
        user.setPhoneNumber(clean(request.phoneNumber()));
        user.setAddress(clean(request.address()));
        user.setCity(clean(request.city()));
        user.setState(clean(request.state()));
        user.setPincode(clean(request.pincode()));
        User saved = userRepository.save(user);
        return ResponseEntity.ok(ProfileView.from(saved));
    }

    private String clean(String value) {
        if (value == null) return null;
        String cleaned = value.trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    private User getCurrentUser(Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Unauthorized - Please log in");
        }

        return userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
