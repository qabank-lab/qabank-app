package com.qabank.auth;

import com.qabank.auth.entity.User;
import com.qabank.security.JwtClaims;
import com.qabank.security.JwtService;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {

    private static final String SECRET = "test-jwt-secret-key-with-more-than-32-bytes-for-hs256";

    @Test
    void shouldGenerateAndParseValidHs256Token() {
        JwtService jwtService = new JwtService(SECRET, 3600);
        Instant now = Instant.now();
        String userId = UUID.randomUUID().toString();
        User user = new User(userId, "Mariana Souza", "52998224725", "mariana@qabank.com", "hash", now, now);

        JwtService.GeneratedToken generated = jwtService.generateToken(user);
        JwtClaims claims = jwtService.parseToken(generated.accessToken());

        assertEquals(generated.jti(), claims.jti());
        assertEquals(userId, claims.userId());
        assertEquals("mariana@qabank.com", claims.email());
        assertNotNull(claims.issuedAt());
        assertNotNull(claims.expiresAt());
        assertEquals(3600, generated.expiresInSeconds());
    }

    @Test
    void shouldThrowExpiredJwtExceptionWhenTokenIsExpired() {
        JwtService expiredService = new JwtService(SECRET, -10);
        Instant now = Instant.now();
        User user = new User(UUID.randomUUID().toString(), "Mariana", "52998224725", "m@qabank.com", "hash", now, now);

        JwtService.GeneratedToken generated = expiredService.generateToken(user);

        assertThrows(ExpiredJwtException.class, () -> expiredService.parseToken(generated.accessToken()));
    }

    @Test
    void shouldRejectTokenSignedWithDifferentSecret() {
        JwtService serviceA = new JwtService(SECRET, 3600);
        JwtService serviceB = new JwtService("another-jwt-secret-key-with-more-than-32-bytes-long", 3600);
        Instant now = Instant.now();
        User user = new User(UUID.randomUUID().toString(), "Mariana", "52998224725", "m@qabank.com", "hash", now, now);

        JwtService.GeneratedToken generated = serviceA.generateToken(user);

        assertThrows(JwtException.class, () -> serviceB.parseToken(generated.accessToken()));
    }
}
