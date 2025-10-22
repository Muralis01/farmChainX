package com.farmchainX.farmChainX.model;

import java.util.Set;

import jakarta.persistence.*;
import lombok.*;

@AllArgsConstructor
@NoArgsConstructor
@Entity
@Data
@EqualsAndHashCode(exclude = "users")   // 👈 Exclude collections!
@Table(name="role")
public class Role {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    @Column(nullable = false, unique = true)  // good to enforce unique role names
    private String roleName;

    @ManyToMany(mappedBy = "roles")
    private Set<User> users;
}
