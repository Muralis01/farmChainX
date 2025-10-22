package com.farmchainX.farmChainX.repo;

import com.farmchainX.farmChainX.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {

    boolean existsByRoleName(String roleUser);

    Optional<Role> findByRoleName(String roleUser);
}
