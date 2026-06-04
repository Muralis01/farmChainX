package com.farmchainX.farmchainX.repository;

import com.farmchainX.farmchainX.model.ConsumerProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ConsumerProfileRepository extends JpaRepository<ConsumerProfile, Long> {
    boolean existsByUserId(Long userId);

    @Query("select profile from ConsumerProfile profile join fetch profile.user where profile.user.id = :userId")
    Optional<ConsumerProfile> findByUserIdWithUser(@Param("userId") Long userId);

    @Query("select profile from ConsumerProfile profile join fetch profile.user where profile.user.id in :userIds")
    List<ConsumerProfile> findAllByUserIdInWithUser(@Param("userIds") Collection<Long> userIds);
}
