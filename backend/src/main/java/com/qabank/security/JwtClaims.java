package com.qabank.security;

import java.time.Instant;

public record JwtClaims(
        String jti,
        String userId,
        String email,
        Instant issuedAt,
        Instant expiresAt
) {
}
