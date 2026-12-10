package com.mrgostepz.bps.webservice.dto;

import com.mrgostepz.bps.webservice.model.Staff;

import java.time.LocalDateTime;

public record StaffResponse(
        Integer staffId,
        String name,
        String username,
        String role,
        String email,
        String phoneNumber,
        String status,
        LocalDateTime createdDate,
        LocalDateTime updatedDate
) {
    public static StaffResponse from(Staff staff) {
        return new StaffResponse(staff.getStaffId(), staff.getName(), staff.getUsername(), staff.getRole(),
                staff.getEmail(), staff.getPhoneNumber(), staff.getStatus(), staff.getCreatedDate(),
                staff.getUpdatedDate());
    }
}
