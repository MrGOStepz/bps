package com.mrgostepz.bps.webservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    private final JwtService jwtService = new JwtService(new ObjectMapper(), "test-signing-secret");

    @Test
    void issuesVerifiableTokenWithRole() {
        String token = jwtService.issue("staff-user", "STAFF", "Staff User");

        var claims = jwtService.validate(token);
        assertTrue(claims.isPresent());
        assertEquals("staff-user", claims.get().subject());
        assertEquals("STAFF", claims.get().role());
        assertEquals("Staff User", claims.get().name());
    }

    @Test
    void rejectsTamperedAndRevokedTokens() {
        String token = jwtService.issue("staff-user", "STAFF", "Staff User");
        assertFalse(jwtService.validate(token + "tampered").isPresent());

        jwtService.revoke(token);
        assertFalse(jwtService.validate(token).isPresent());
    }

    @Test
    void rememberMeIssuesLongerLivedToken() {
        var standardExpiry = jwtService.validate(jwtService.issue("staff-user", "STAFF", "Staff User"))
                .orElseThrow().expiresAt();
        var rememberMeExpiry = jwtService.validate(
                jwtService.issue("staff-user", "STAFF", "Staff User", true))
                .orElseThrow().expiresAt();

        Duration extension = Duration.between(standardExpiry, rememberMeExpiry);
        assertTrue(extension.compareTo(Duration.ofDays(29)) > 0);
        assertTrue(extension.compareTo(Duration.ofDays(30)) < 0);
    }
}
