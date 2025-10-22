package com.farmchainX.farmChainX.repo;

import com.farmchainX.farmChainX.model.Role;
import com.farmchainX.farmChainX.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email); // find user by email
    boolean existsByEmail(String email);      // check if email exists
}
