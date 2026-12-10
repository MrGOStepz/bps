package com.mrgostepz.bps.webservice.dto;

import lombok.Data;

@Data
public class StaffCreateRequest {
    private String name;
    private String username;
    private String password;
    private String role;
    private String email;
    private String phoneNumber;
    private String status;
}
