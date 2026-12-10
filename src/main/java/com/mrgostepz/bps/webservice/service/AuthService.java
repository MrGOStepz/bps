package com.mrgostepz.bps.webservice.service;

import com.mrgostepz.bps.webservice.dto.LoginRequest;
import com.mrgostepz.bps.webservice.dto.LoginResponse;
import com.mrgostepz.bps.webservice.model.Staff;
import com.mrgostepz.bps.webservice.repository.StaffRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
public class AuthService {

    private final StaffRepository staffRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private static final Set<String> ROLES = Set.of("ADMIN", "SALE", "STAFF", "DELIVERY");

    public AuthService(StaffRepository staffRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.staffRepository = staffRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        if (request == null || request.getUsername() == null || request.getUsername().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            return new LoginResponse(false, null, null, "Username and password are required", null);
        }
        return staffRepository.findByUsernameIgnoreCase(request.getUsername().trim())
                .filter(staff -> "active".equalsIgnoreCase(staff.getStatus()))
                .filter(staff -> staff.getPassword() != null
                        && passwordEncoder.matches(request.getPassword(), staff.getPassword()))
                .filter(staff -> staff.getRole() != null && ROLES.contains(staff.getRole()))
                .map(this::loginResponse)
                .orElseGet(() -> new LoginResponse(false, null, null, "Invalid username or password", null));
    }

    public LoginResponse guestLogin() {
        return new LoginResponse(true, "DELIVERY", "Guest", "OK",
                jwtService.issue("guest", "DELIVERY", "Guest"));
    }

    public void logout(String token) {
        jwtService.revoke(token);
    }

    private LoginResponse loginResponse(Staff staff) {
        return new LoginResponse(true, staff.getRole(), staff.getName(), "OK",
                jwtService.issue(staff.getUsername(), staff.getRole(), staff.getName()));
    }
}
