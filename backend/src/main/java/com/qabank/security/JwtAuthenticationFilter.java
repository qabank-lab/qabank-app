package com.qabank.security;

import com.qabank.auth.repository.RevokedTokenRepository;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final List<String> PUBLIC_PATHS = List.of(
            "/api/v1/system/status",
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/actuator/health",
            "/swagger-ui.html",
            "/swagger-ui/**",
            "/v3/api-docs/**"
    );

    private final AntPathMatcher pathMatcher = new AntPathMatcher();
    private final JwtService jwtService;
    private final RevokedTokenRepository revokedTokenRepository;
    private final ProblemDetailResponseWriter problemDetailResponseWriter;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            RevokedTokenRepository revokedTokenRepository,
            ProblemDetailResponseWriter problemDetailResponseWriter
    ) {
        this.jwtService = jwtService;
        this.revokedTokenRepository = revokedTokenRepository;
        this.problemDetailResponseWriter = problemDetailResponseWriter;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return PUBLIC_PATHS.stream().anyMatch(pattern -> pathMatcher.match(pattern, path));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(BEARER_PREFIX.length()).trim();
        if (token.isEmpty()) {
            problemDetailResponseWriter.write(
                    request,
                    response,
                    HttpStatus.UNAUTHORIZED,
                    "Unauthorized",
                    "Token de autenticação ausente ou inválido.",
                    "UNAUTHORIZED"
            );
            return;
        }

        JwtClaims claims;
        try {
            claims = jwtService.parseToken(token);
        } catch (ExpiredJwtException ex) {
            problemDetailResponseWriter.write(
                    request,
                    response,
                    HttpStatus.UNAUTHORIZED,
                    "Token Expired",
                    "Sessão expirada. Faça login novamente.",
                    "TOKEN_EXPIRED"
            );
            return;
        } catch (JwtException | IllegalArgumentException ex) {
            problemDetailResponseWriter.write(
                    request,
                    response,
                    HttpStatus.UNAUTHORIZED,
                    "Unauthorized",
                    "Token de autenticação inválido.",
                    "UNAUTHORIZED"
            );
            return;
        }

        if (claims.jti() == null || claims.userId() == null || claims.expiresAt() == null) {
            problemDetailResponseWriter.write(
                    request,
                    response,
                    HttpStatus.UNAUTHORIZED,
                    "Unauthorized",
                    "Token de autenticação inválido.",
                    "UNAUTHORIZED"
            );
            return;
        }

        if (revokedTokenRepository.existsById(claims.jti())) {
            problemDetailResponseWriter.write(
                    request,
                    response,
                    HttpStatus.UNAUTHORIZED,
                    "Token Revoked",
                    "Token revogado. Faça login novamente.",
                    "TOKEN_REVOKED"
            );
            return;
        }

        AuthenticatedUser principal = new AuthenticatedUser(
                claims.userId(),
                claims.email(),
                claims.jti(),
                claims.expiresAt()
        );
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(principal, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(authentication);

        filterChain.doFilter(request, response);
    }
}
