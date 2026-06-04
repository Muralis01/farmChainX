package com.farmchainX.farmchainX.configuration;

import com.farmchainX.farmchainX.model.Role;
import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.RoleRepository;
import com.farmchainX.farmchainX.repository.UserRepository;
import com.farmchainX.farmchainX.service.RoleProfileService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final RoleProfileService roleProfileService;

    public DataSeeder(RoleRepository roleRepo,
                      UserRepository userRepo,
                      PasswordEncoder encoder,
                      RoleProfileService roleProfileService) {
        this.roleRepo = roleRepo;
        this.userRepo = userRepo;
        this.encoder = encoder;
        this.roleProfileService = roleProfileService;
    }

    @Override
    public void run(String... args) {
        String[] roles = {"ROLE_CONSUMER", "ROLE_FARMER", "ROLE_DISTRIBUTOR", "ROLE_RETAILER", "ROLE_ADMIN"};
        for (String r : roles) {
            if (!roleRepo.existsByName(r)) {
                Role role = new Role();
                role.setName(r);
                roleRepo.save(role);
            }
        }

        String email = "admin@farmchainx.com";

        if (!userRepo.existsByEmail(email)) {
            Role adminRole = roleRepo.findByName("ROLE_ADMIN").orElseThrow();

            User admin = new User();
            admin.setName("Admin");
            admin.setEmail(email);
            admin.setPassword(encoder.encode("admin123"));
            admin.setRoles(Set.of(adminRole));

            userRepo.save(admin);

            System.out.println("Default admin created: " + email + " | password: admin123");
        } else {
            System.out.println("Default admin available: " + email + " | password: admin123");
        }

        userRepo.findAll().forEach(roleProfileService::ensureProfilesForUser);
    }
}
