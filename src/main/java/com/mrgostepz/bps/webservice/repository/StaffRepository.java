package com.mrgostepz.bps.webservice.repository;

import com.mrgostepz.bps.webservice.model.Staff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StaffRepository extends JpaRepository<Staff, Integer> {

    Optional<Staff> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCaseAndStaffIdNot(String username, Integer staffId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndStaffIdNot(String email, Integer staffId);

    java.util.List<Staff> findByUsernameContainingIgnoreCaseOrNameContainingIgnoreCase(
            String username, String name);

    long countByRole(String role);
}
