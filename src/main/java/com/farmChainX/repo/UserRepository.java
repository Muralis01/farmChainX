package com.farmChainX.repo;

import com.farmChainX.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email); // find user by email
    boolean existsByEmail(String email);      // check if email exists
}
