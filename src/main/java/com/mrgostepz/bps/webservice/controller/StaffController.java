package com.mrgostepz.bps.webservice.controller;

import com.mrgostepz.bps.webservice.dto.ResetPasswordRequest;
import com.mrgostepz.bps.webservice.dto.ResetPasswordResponse;
import com.mrgostepz.bps.webservice.dto.StaffCreateRequest;
import com.mrgostepz.bps.webservice.dto.StaffResponse;
import com.mrgostepz.bps.webservice.dto.StaffStatusRequest;
import com.mrgostepz.bps.webservice.dto.StaffUpdateRequest;
import com.mrgostepz.bps.webservice.model.Staff;
import com.mrgostepz.bps.webservice.repository.StaffRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private static final Logger logger = LoggerFactory.getLogger(StaffController.class);
    private static final Set<String> ROLES = Set.of("ADMIN", "SALE", "STAFF", "DELIVERY");
    private static final char[] PASSWORD_CHARS =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%".toCharArray();
    private final StaffRepository staffRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public StaffController(StaffRepository staffRepository, PasswordEncoder passwordEncoder) {
        this.staffRepository = staffRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public List<StaffResponse> getAll(@RequestParam(required = false) String search) {
        List<Staff> staff = search == null || search.isBlank()
                ? staffRepository.findAll()
                : staffRepository.findByUsernameContainingIgnoreCaseOrNameContainingIgnoreCase(search, search);
        return staff.stream().map(StaffResponse::from).toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<StaffResponse> getById(@PathVariable Integer id) {
        return staffRepository.findById(id).map(StaffResponse::from)
                .map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody StaffCreateRequest request) {
        if (request == null || request.getName() == null || request.getName().isBlank()
                || request.getUsername() == null || request.getUsername().isBlank()
                || request.getPassword() == null || request.getPassword().isBlank()) {
            return ResponseEntity.badRequest().body("Name, username, and password are required");
        }
        if (request.getPassword().length() < 4) {
            return ResponseEntity.badRequest().body("Password must be at least 4 characters");
        }
        if (request.getRole() == null || !ROLES.contains(request.getRole())) {
            return ResponseEntity.badRequest().body("A valid role is required");
        }
        if (request.getStatus() != null
                && !(request.getStatus().equalsIgnoreCase("active")
                || request.getStatus().equalsIgnoreCase("inactive"))) {
            return ResponseEntity.badRequest().body("Status must be active or inactive");
        }
        String username = request.getUsername().trim();
        if (staffRepository.existsByUsernameIgnoreCase(username)) {
            return ResponseEntity.badRequest().body("Username is already in use");
        }
        String email = request.getEmail() == null || request.getEmail().isBlank()
                ? null : request.getEmail().trim();
        if (email != null && staffRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.badRequest().body("Email is already in use");
        }
        Staff staff = new Staff();
        staff.setName(request.getName().trim());
        staff.setUsername(username);
        staff.setPassword(passwordEncoder.encode(request.getPassword()));
        staff.setRole(request.getRole());
        staff.setEmail(email);
        staff.setPhoneNumber(request.getPhoneNumber() == null || request.getPhoneNumber().isBlank()
                ? null : request.getPhoneNumber().trim());
        staff.setStatus(request.getStatus() == null || request.getStatus().isBlank()
                ? "active" : request.getStatus().toLowerCase(Locale.ROOT));
        return ResponseEntity.ok(StaffResponse.from(staffRepository.save(staff)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody StaffUpdateRequest request) {
        if (request == null || request.getUsername() == null || request.getUsername().isBlank()) {
            return ResponseEntity.badRequest().body("Username is required");
        }
        if (request.getName() == null || request.getName().isBlank()) {
            return ResponseEntity.badRequest().body("Name is required");
        }
        if (request.getRole() == null || !ROLES.contains(request.getRole())) {
            return ResponseEntity.badRequest().body("A valid role is required");
        }
        if (request.getStatus() == null
                || !(request.getStatus().equalsIgnoreCase("active")
                || request.getStatus().equalsIgnoreCase("inactive"))) {
            return ResponseEntity.badRequest().body("Status must be active or inactive");
        }
        String username = request.getUsername().trim();
        String email = request.getEmail() == null || request.getEmail().isBlank()
                ? null : request.getEmail().trim();
        if (staffRepository.existsByUsernameIgnoreCaseAndStaffIdNot(username, id)) {
            return ResponseEntity.badRequest().body("Username is already in use");
        }
        if (email != null && staffRepository.existsByEmailIgnoreCaseAndStaffIdNot(email, id)) {
            return ResponseEntity.badRequest().body("Email is already in use");
        }
        return staffRepository.findById(id).map(existing -> {
            String previousStatus = existing.getStatus();
            existing.setName(request.getName());
            existing.setUsername(username);
            existing.setRole(request.getRole());
            if (email != null) {
                existing.setEmail(email);
            }
            if (request.getPhoneNumber() != null && !request.getPhoneNumber().isBlank()) {
                existing.setPhoneNumber(request.getPhoneNumber().trim());
            }
            existing.setStatus(request.getStatus().toLowerCase(Locale.ROOT));
            Staff saved = staffRepository.save(existing);
            logStatusChange(saved, previousStatus, saved.getStatus());
            return ResponseEntity.ok(StaffResponse.from(saved));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Integer id, @RequestBody StaffStatusRequest request) {
        if (request == null || request.getStatus() == null
                || !(request.getStatus().equalsIgnoreCase("active")
                || request.getStatus().equalsIgnoreCase("inactive"))) {
            return ResponseEntity.badRequest().body("Status must be active or inactive");
        }
        return staffRepository.findById(id).map(staff -> {
            String previousStatus = staff.getStatus();
            staff.setStatus(request.getStatus().toLowerCase(Locale.ROOT));
            Staff saved = staffRepository.save(staff);
            logStatusChange(saved, previousStatus, saved.getStatus());
            return ResponseEntity.ok(StaffResponse.from(saved));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ResetPasswordResponse> resetPassword(@RequestBody ResetPasswordRequest request) {
        if (request == null || request.getStaffId() == null) {
            return ResponseEntity.badRequest().body(new ResetPasswordResponse(false, "Staff ID is required", null));
        }
        String newPassword = request.getNewPassword();
        boolean generated = newPassword == null || newPassword.isBlank();
        if (generated) {
            newPassword = generateTemporaryPassword();
        } else if (newPassword.length() < 4) {
            return ResponseEntity.badRequest().body(
                    new ResetPasswordResponse(false, "Password must be at least 4 characters", null));
        }
        String passwordToSave = newPassword;
        return staffRepository.findById(request.getStaffId()).map(staff -> {
            staff.setPassword(passwordEncoder.encode(passwordToSave));
            staffRepository.save(staff);
            return ResponseEntity.ok(new ResetPasswordResponse(true, "Password reset successfully",
                    generated ? passwordToSave : null));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    private String generateTemporaryPassword() {
        StringBuilder password = new StringBuilder(14);
        for (int i = 0; i < 14; i++) {
            password.append(PASSWORD_CHARS[secureRandom.nextInt(PASSWORD_CHARS.length)]);
        }
        return password.toString();
    }

    private void logStatusChange(Staff staff, String previousStatus, String newStatus) {
        if (!newStatus.equalsIgnoreCase(previousStatus)) {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            String actor = authentication == null ? "unknown" : authentication.getName();
            logger.info("Staff status changed by '{}' for staff '{}' ({} -> {})",
                    actor, staff.getUsername(), previousStatus, newStatus);
        }
    }
}
