package com.farmChainX.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AdminOverview {

    private long totalUsers;
    private long totalProducts;
    private long totalTransactions;
    private long totalFeedbacks;
}

