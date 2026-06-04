package com.farmchainX.farmchainX.dto;

import java.util.List;

public class AuthResponse {

    private String token;
    private String role;
    private List<String> roles;
    private String email;
    private String name;
    private String phoneNumber;
    private String address;
    private String city;
    private String state;
    private String pincode;

    public AuthResponse(String token, String role, List<String> roles, String email, String name) {
        this.token = token;
        this.role = role;
        this.roles = roles;
        this.email = email;
        this.name = name;
    }

    public AuthResponse(
            String token,
            String role,
            List<String> roles,
            String email,
            String name,
            String phoneNumber,
            String address,
            String city,
            String state,
            String pincode
    ) {
        this(token, role, roles, email, name);
        this.phoneNumber = phoneNumber;
        this.address = address;
        this.city = city;
        this.state = state;
        this.pincode = pincode;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public List<String> getRoles() {
        return roles;
    }

    public void setRoles(List<String> roles) {
        this.roles = roles;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getPincode() {
        return pincode;
    }

    public void setPincode(String pincode) {
        this.pincode = pincode;
    }
}
