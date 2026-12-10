package com.mrgostepz.bps.webservice.controller;

import com.mrgostepz.bps.webservice.dto.ResetPasswordRequest;
import com.mrgostepz.bps.webservice.dto.ResetPasswordResponse;
import com.mrgostepz.bps.webservice.dto.StaffCreateRequest;
import com.mrgostepz.bps.webservice.dto.StaffResponse;
import com.mrgostepz.bps.webservice.dto.StaffUpdateRequest;
import com.mrgostepz.bps.webservice.model.Staff;
import com.mrgostepz.bps.webservice.repository.StaffRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
        Staff staff = new Staff();
        staff.setName(request.getName().trim());
        staff.setUsername(username);
        staff.setPassword(passwordEncoder.encode(request.getPassword()));
        staff.setRole(request.getRole());
        staff.setEmail(request.getEmail());
        staff.setPhoneNumber(request.getPhoneNumber());
        staff.setStatus(request.getStatus() == null || request.getStatus().isBlank()
                ? "active" : request.getStatus().toLowerCase(Locale.ROOT));
        return ResponseEntity.ok(StaffResponse.from(staffRepository.save(staff)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody StaffUpdateRequest request) {
        if (request == null || request.getUsername() == null || request.getUsername().isBlank()) {
            return ResponseEntity.badRequest().body("Username is required");
        }
        if (request.getRole() == null || !ROLES.contains(request.getRole())) {
            return ResponseEntity.badRequest().body("A valid role is required");
        }
        if (request.getStatus() == null
                || !(request.getStatus().equalsIgnoreCase("active")
                || request.getStatus().equalsIgnoreCase("inactive"))) {
            return ResponseEntity.badRequest().body("Status must be active or inactive");
        }
        if (staffRepository.existsByUsernameIgnoreCaseAndStaffIdNot(request.getUsername().trim(), id)) {
            return ResponseEntity.badRequest().body("Username is already in use");
        }
        return staffRepository.findById(id).map(existing -> {
            existing.setName(request.getName());
            existing.setUsername(request.getUsername().trim());
            existing.setRole(request.getRole());
            existing.setEmail(request.getEmail());
            existing.setPhoneNumber(request.getPhoneNumber());
            existing.setStatus(request.getStatus().toLowerCase(Locale.ROOT));
            return ResponseEntity.ok(StaffResponse.from(staffRepository.save(existing)));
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
}
