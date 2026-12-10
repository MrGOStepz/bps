package com.mrgostepz.bps.webservice.dto;

import lombok.Data;

@Data
public class ResetPasswordRequest {
    private Integer staffId;
    private String newPassword;
}
