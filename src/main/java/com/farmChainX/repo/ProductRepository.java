package com.farmChainX.repo;

import java.time.LocalDate;
import java.util.List;

import com.farmChainX.model.Product;
import com.farmChainX.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByFarmerId(Long farmerId);
    List<Product> findByFarmer(User farmer);

    @Query("SELECT p FROM Product p " +
            "WHERE (:cropName IS NULL OR p.cropName = :cropName) " +
            "AND (:endDate IS NULL OR p.harvestDate <= :endDate)")
    List<Product> filterProducts(
            @Param("cropName") String cropName,
            @Param("endDate") LocalDate endDate);

}