package com.farmchainX.farmChainX.repo;

import java.util.List;

import com.farmchainX.farmChainX.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByFarmerId(Long farmerId);
}