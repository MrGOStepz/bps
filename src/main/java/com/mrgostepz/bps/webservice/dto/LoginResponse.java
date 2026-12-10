package com.mrgostepz.bps.webservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {
    private boolean success;
    private String role;
    private String name;
    private String message;
    private String token;
    private String username;
    private String status;
}
