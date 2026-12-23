package com.qabank.security;

import java.time.Instant;

public record AuthenticatedUser(
        String userId,
        String email,
        String jti,
        Instant expiresAt
) {
}
