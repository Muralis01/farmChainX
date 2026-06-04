package com.farmchainX.farmchainX.repository;

import com.farmchainX.farmchainX.model.RetailerProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RetailerProfileRepository extends JpaRepository<RetailerProfile, Long> {
    boolean existsByUserId(Long userId);
    Optional<RetailerProfile> findByUserId(Long userId);
}
