package com.mrgostepz.bps.webservice.service;

import com.mrgostepz.bps.webservice.model.Staff;
import com.mrgostepz.bps.webservice.repository.StaffRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class StaffPasswordMigration implements ApplicationRunner {

    private final StaffRepository staffRepository;
    private final PasswordEncoder passwordEncoder;

    public StaffPasswordMigration(StaffRepository staffRepository, PasswordEncoder passwordEncoder) {
        this.staffRepository = staffRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (Staff staff : staffRepository.findAll()) {
            boolean changed = false;
            if (staff.getUsername() == null || staff.getUsername().isBlank()) {
                String name = staff.getName() == null ? "" : staff.getName().toLowerCase(Locale.ROOT)
                        .replaceAll("[^a-z0-9]+", ".");
                name = name.replaceAll("^\\.+|\\.+$", "");
                if (name.length() > 200) {
                    name = name.substring(0, 200);
                }
                staff.setUsername((name.isBlank() ? "staff" : name) + "." + staff.getStaffId());
                changed = true;
            }
            if (staff.getPassword() != null && !isBcryptHash(staff.getPassword())) {
                staff.setPassword(passwordEncoder.encode(staff.getPassword()));
                changed = true;
            }
            String status = staff.getStatus();
            if (status == null || status.isBlank()) {
                staff.setStatus("active");
                changed = true;
            } else if (status.equalsIgnoreCase("active") || status.equalsIgnoreCase("inactive")) {
                if (!status.equals(status.toLowerCase(Locale.ROOT))) {
                    staff.setStatus(status.toLowerCase(Locale.ROOT));
                    changed = true;
                }
            } else {
                staff.setStatus("inactive");
                changed = true;
            }
            if (changed) {
                staffRepository.save(staff);
            }
        }
    }

    private boolean isBcryptHash(String password) {
        return password.startsWith("$2a$") || password.startsWith("$2b$") || password.startsWith("$2y$");
    }
}
