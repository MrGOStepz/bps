package com.mrgostepz.bps.webservice.dto;

public record ResetPasswordResponse(boolean success, String message, String temporaryPassword) {
}
