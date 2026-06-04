package com.farmchainX.farmchainX.service;

import com.farmchainX.farmchainX.model.AdminProfile;
import com.farmchainX.farmchainX.model.ConsumerProfile;
import com.farmchainX.farmchainX.model.DistributorProfile;
import com.farmchainX.farmchainX.model.FarmerProfile;
import com.farmchainX.farmchainX.model.RetailerProfile;
import com.farmchainX.farmchainX.model.Role;
import com.farmchainX.farmchainX.model.User;
import com.farmchainX.farmchainX.repository.AdminProfileRepository;
import com.farmchainX.farmchainX.repository.ConsumerProfileRepository;
import com.farmchainX.farmchainX.repository.DistributorProfileRepository;
import com.farmchainX.farmchainX.repository.FarmerProfileRepository;
import com.farmchainX.farmchainX.repository.RetailerProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoleProfileService {

    private final FarmerProfileRepository farmerProfileRepository;
    private final RetailerProfileRepository retailerProfileRepository;
    private final DistributorProfileRepository distributorProfileRepository;
    private final ConsumerProfileRepository consumerProfileRepository;
    private final AdminProfileRepository adminProfileRepository;

    public RoleProfileService(
            FarmerProfileRepository farmerProfileRepository,
            RetailerProfileRepository retailerProfileRepository,
            DistributorProfileRepository distributorProfileRepository,
            ConsumerProfileRepository consumerProfileRepository,
            AdminProfileRepository adminProfileRepository
    ) {
        this.farmerProfileRepository = farmerProfileRepository;
        this.retailerProfileRepository = retailerProfileRepository;
        this.distributorProfileRepository = distributorProfileRepository;
        this.consumerProfileRepository = consumerProfileRepository;
        this.adminProfileRepository = adminProfileRepository;
    }

    @Transactional
    public void ensureProfilesForUser(User user) {
        if (user == null || user.getId() == null) {
            return;
        }

        for (Role role : user.getRoles()) {
            ensureProfileForRole(user, role.getName());
        }
    }

    @Transactional
    public void ensureProfileForRole(User user, String roleName) {
        if (user == null || user.getId() == null || roleName == null) {
            return;
        }

        switch (roleName.toUpperCase()) {
            case "ROLE_FARMER" -> ensureFarmerProfile(user);
            case "ROLE_RETAILER" -> ensureRetailerProfile(user);
            case "ROLE_DISTRIBUTOR" -> ensureDistributorProfile(user);
            case "ROLE_CONSUMER" -> ensureConsumerProfile(user);
            case "ROLE_ADMIN" -> ensureAdminProfile(user);
            default -> {
            }
        }
    }

    private void ensureFarmerProfile(User user) {
        if (!farmerProfileRepository.existsByUserId(user.getId())) {
            FarmerProfile profile = new FarmerProfile();
            profile.setUser(user);
            farmerProfileRepository.save(profile);
        }
    }

    private void ensureRetailerProfile(User user) {
        if (!retailerProfileRepository.existsByUserId(user.getId())) {
            RetailerProfile profile = new RetailerProfile();
            profile.setUser(user);
            retailerProfileRepository.save(profile);
        }
    }

    private void ensureDistributorProfile(User user) {
        if (!distributorProfileRepository.existsByUserId(user.getId())) {
            DistributorProfile profile = new DistributorProfile();
            profile.setUser(user);
            distributorProfileRepository.save(profile);
        }
    }

    private void ensureConsumerProfile(User user) {
        if (!consumerProfileRepository.existsByUserId(user.getId())) {
            ConsumerProfile profile = new ConsumerProfile();
            profile.setUser(user);
            consumerProfileRepository.save(profile);
        }
    }

    private void ensureAdminProfile(User user) {
        if (!adminProfileRepository.existsByUserId(user.getId())) {
            AdminProfile profile = new AdminProfile();
            profile.setUser(user);
            adminProfileRepository.save(profile);
        }
    }
}
