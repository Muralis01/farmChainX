package com.farmChainX.model;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Data
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "supply_chain_log")
public class SupplyChainLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long productId;          // Product being tracked
    private Long fromUserId;         // Who handed over the product
    private Long toUserId;           // Who received the product
    private LocalDateTime timestamp; // When the handover occurred
    private String location;         // Place of handover (village, warehouse, etc.)
    private String notes;            // Optional extra details
    private String prevHash;         // Hash of previous block
    private String hash;             // Hash of this block for verification
}