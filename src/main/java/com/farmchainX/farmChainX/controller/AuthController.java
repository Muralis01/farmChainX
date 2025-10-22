package com.farmchainX.farmChainX.controller;
import com.farmchainX.farmChainX.dto.AuthResponse;
import com.farmchainX.farmChainX.dto.LoginRequest;
import com.farmchainX.farmChainX.dto.RegisterRequest;
import com.farmchainX.farmChainX.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    public AuthController(AuthService authService) {
        this.authService = authService;
    }
    @PostMapping("/register")
    public ResponseEntity<String> register(@RequestBody RegisterRequest request) {
        String result = authService.register(request);
        return ResponseEntity.ok(result);
    }
    // 🆕 Login API
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest login){
        return ResponseEntity.ok(authService.login(login));
    }

}