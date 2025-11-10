package com.farmChainX.dto;

import lombok.Data;

@Data
public class FeedbackRequest {
    private int rating;
    private String comment;
}