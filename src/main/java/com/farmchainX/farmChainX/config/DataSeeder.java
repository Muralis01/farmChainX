package com.farmchainX.farmChainX.config;

import com.farmchainX.farmChainX.model.Role;
import com.farmchainX.farmChainX.model.User;
import com.farmchainX.farmChainX.repo.RoleRepository;
import com.farmchainX.farmChainX.repo.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(RoleRepository roleRepository, UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {

        System.out.println("🔹 Starting DataSeeder initialization...");

        String[] roles = {"ROLE_CONSUMER", "ROLE_FARMER", "ROLE_DISTRIBUTER", "ROLE_RETAILER","ROLE_ADMIN"};

        for (String roleName : roles) {
            if (!roleRepository.existsByRoleName(roleName)) {
                Role role = new Role();
                role.setRoleName(roleName);
                roleRepository.save(role);
                System.out.println("✅ Created role: " + roleName);
            } else {
                System.out.println("ℹ️ Role already exists: " + roleName);
            }
        }

        if (!userRepository.existsByEmail("admin@example.com")) {
            Role adminRole = roleRepository.findByRoleName("ROLE_ADMIN")
                    .orElseThrow(() -> new RuntimeException("❌ Admin role not found"));

            User user = new User();
            user.setEmail("admin@example.com");
            user.setName("admin");
            user.setPassword(passwordEncoder.encode("admin123"));
            user.setRoles(Set.of(adminRole));
            userRepository.save(user);
            System.out.println("✅ Default admin user created: admin@example.com (password: admin123)");
        } else {
            System.out.println("ℹ️ Admin user already exists. Skipping creation.");
        }

        System.out.println("🎯 DataSeeder completed successfully!");
    }
}
