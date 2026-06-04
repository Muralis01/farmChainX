package com.farmchainX.farmchainX.service;

import com.farmchainX.farmchainX.Security.JwtUtil;
import com.farmchainX.farmchainX.dto.AuthResponse;
import com.farmchainX.farmchainX.dto.LoginRequest;
import com.farmchainX.farmchainX.dto.RegisterRequest;
import com.farmchainX.farmchainX.model.Role;
import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.RoleRepository;
import com.farmchainX.farmchainX.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Set;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final RoleProfileService roleProfileService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            RoleProfileService roleProfileService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.roleProfileService = roleProfileService;
    }

    public AuthResponse register(RegisterRequest request) {
        String roleInput = request.getRole().trim().toUpperCase();

        if (!Set.of("CONSUMER", "FARMER", "DISTRIBUTOR", "RETAILER")
                .contains(roleInput)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only Consumer, Farmer, Distributor, Retailer allowed");
        }

        Role role = roleRepository.findByName("ROLE_" + roleInput)
                .orElseThrow(() -> new RuntimeException("Role not found in DB"));

        User user = userRepository.findByEmail(request.getEmail()).orElse(null);

        if (user != null) {
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Email already exists with a different password");
            }

            boolean alreadyHasRole = user.getRoles().stream()
                    .anyMatch(existingRole -> existingRole.getName().equalsIgnoreCase(role.getName()));

            if (alreadyHasRole) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "This account already has that role");
            }

            user.getRoles().add(role);
            if (request.getName() != null && !request.getName().isBlank()) {
                user.setName(request.getName().trim());
            }
            applyContactFields(user, request);
        } else {
            user = new User();
            user.setName(request.getName());
            user.setEmail(request.getEmail());
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            user.setRoles(Set.of(role));
            applyContactFields(user, request);
        }

        userRepository.save(user);
        roleProfileService.ensureProfilesForUser(user);

        List<String> roles = user.getRoles()
                .stream()
                .map(Role::getName)
                .sorted(Comparator.comparingInt(this::rolePriority).thenComparing(String::compareTo))
                .toList();

        String primaryRole = roles.stream()
                .findFirst()
                .orElse(role.getName());

        return authResponse(null, primaryRole, roles, user);
    }

    public AuthResponse login(LoginRequest login) {

        User user = userRepository.findByEmail(login.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(login.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid password!");
        }

        List<String> roles = user.getRoles()
                .stream()
                .map(Role::getName)
                .sorted(Comparator.comparingInt(this::rolePriority).thenComparing(String::compareTo))
                .toList();

        String primaryRole = roles.stream()
                .findFirst()
                .orElse("ROLE_CONSUMER");

        String token = jwtUtil.generateToken(user.getEmail(), primaryRole, roles, user.getId());

        return authResponse(token, primaryRole, roles, user);
    }

    private void applyContactFields(User user, RegisterRequest request) {
        user.setPhoneNumber(clean(request.getPhoneNumber()));
        user.setAddress(clean(request.getAddress()));
        user.setCity(clean(request.getCity()));
        user.setState(clean(request.getState()));
        user.setPincode(clean(request.getPincode()));
    }

    private String clean(String value) {
        if (value == null) return null;
        String cleaned = value.trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    private AuthResponse authResponse(String token, String primaryRole, List<String> roles, User user) {
        return new AuthResponse(
                token,
                primaryRole,
                roles,
                user.getEmail(),
                user.getName(),
                user.getPhoneNumber(),
                user.getAddress(),
                user.getCity(),
                user.getState(),
                user.getPincode()
        );
    }

    private int rolePriority(String roleName) {
        return switch (roleName) {
            case "ROLE_ADMIN" -> 0;
            case "ROLE_RETAILER" -> 1;
            case "ROLE_DISTRIBUTOR" -> 2;
            case "ROLE_FARMER" -> 3;
            case "ROLE_CONSUMER" -> 4;
            default -> 99;
        };
    }
}
