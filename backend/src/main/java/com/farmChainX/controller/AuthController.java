package com.farmChainX.controller;
import com.farmChainX.dto.AuthResponse;
import com.farmChainX.dto.LoginRequest;
import com.farmChainX.dto.RegisterRequest;
import com.farmChainX.repo.UserRepository;
import com.farmChainX.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @Autowired
    private  AuthService authService;
    @Autowired
    private  UserRepository userRepository;
//    public AuthController(AuthService authService,UserRepository userRepository) {
//        this.authService = authService;
//        this.userRepository = userRepository
//    }
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest register) {
        if (userRepository.existsByEmail(register.getEmail())) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Email already exists!")
            );
        }

        AuthResponse response = authService.register(register);
        return ResponseEntity.ok(response);
    }

    // 🆕 Login API
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest login){
        return ResponseEntity.ok(authService.login(login));
    }
}