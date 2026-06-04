package com.farmchainX.farmchainX.repository;

import com.farmchainX.farmchainX.model.DistributorProfile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DistributorProfileRepository extends JpaRepository<DistributorProfile, Long> {
    boolean existsByUserId(Long userId);
}
