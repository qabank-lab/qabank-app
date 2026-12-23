package com.qabank.auth;

import com.qabank.auth.dto.LoginRequest;
import com.qabank.auth.dto.LoginResponse;
import com.qabank.auth.dto.MeResponse;
import com.qabank.auth.dto.RegisterRequest;
import com.qabank.auth.dto.RegisterResponse;
import com.qabank.auth.entity.Account;
import com.qabank.auth.entity.RevokedToken;
import com.qabank.auth.entity.User;
import com.qabank.auth.repository.AccountRepository;
import com.qabank.auth.repository.RevokedTokenRepository;
import com.qabank.auth.repository.UserRepository;
import com.qabank.auth.validation.CpfValidator;
import com.qabank.exception.ApiException;
import com.qabank.security.AuthenticatedUser;
import com.qabank.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.UUID;

import static net.logstash.logback.argument.StructuredArguments.kv;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final int MAX_ACCOUNT_GENERATION_ATTEMPTS = 20;
    private static final BigDecimal INITIAL_BALANCE = new BigDecimal("0.00");

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final RevokedTokenRepository revokedTokenRepository;
    private final CpfValidator cpfValidator;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            UserRepository userRepository,
            AccountRepository accountRepository,
            RevokedTokenRepository revokedTokenRepository,
            CpfValidator cpfValidator,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.revokedTokenRepository = revokedTokenRepository;
        this.cpfValidator = cpfValidator;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String sanitizedCpf = cpfValidator.sanitize(request.cpf());
        if (!cpfValidator.isValid(sanitizedCpf)) {
            logFailure("USER_REGISTERED", null, "INVALID_CPF", "User registration failed: invalid CPF");
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CPF", "Invalid CPF", "CPF inválido.");
        }

        if (userRepository.existsByCpf(sanitizedCpf)) {
            logFailure("USER_REGISTERED", null, "CPF_ALREADY_EXISTS", "User registration failed: CPF already exists");
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CPF_ALREADY_EXISTS",
                    "CPF Already Exists",
                    "CPF já cadastrado no sistema."
            );
        }

        if (userRepository.existsByEmail(request.email())) {
            logFailure("USER_REGISTERED", null, "EMAIL_ALREADY_EXISTS", "User registration failed: email already exists");
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "EMAIL_ALREADY_EXISTS",
                    "Email Already Exists",
                    "E-mail já cadastrado no sistema."
            );
        }

        Instant now = Instant.now();
        String userId = UUID.randomUUID().toString();
        String passwordHash = passwordEncoder.encode(request.password());

        User user = new User(
                userId,
                request.fullName(),
                sanitizedCpf,
                request.email(),
                passwordHash,
                now,
                now
        );
        userRepository.save(user);

        String accountNumber = generateUniqueAccountNumber();
        Account account = new Account(
                UUID.randomUUID().toString(),
                userId,
                accountNumber,
                INITIAL_BALANCE,
                now
        );
        accountRepository.save(account);

        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "USER_REGISTERED")) {
            log.info(
                    "User registered successfully",
                    kv("userId", userId),
                    kv("outcome", "SUCCESS")
            );
        }

        return new RegisterResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                account.getAccountNumber(),
                user.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email()).orElse(null);
        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            logFailure(
                    "AUTH_LOGIN",
                    user != null ? user.getId() : null,
                    "INVALID_CREDENTIALS",
                    "User login failed: invalid credentials"
            );
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "INVALID_CREDENTIALS",
                    "Invalid Credentials",
                    "E-mail ou senha inválidos."
            );
        }

        Account account = accountRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "ACCOUNT_NOT_FOUND",
                        "Account Not Found",
                        "Conta não encontrada para o usuário."
                ));

        JwtService.GeneratedToken token = jwtService.generateToken(user);

        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "AUTH_LOGIN")) {
            log.info(
                    "User authenticated successfully",
                    kv("userId", user.getId()),
                    kv("outcome", "SUCCESS")
            );
        }

        return new LoginResponse(
                token.accessToken(),
                "Bearer",
                token.expiresInSeconds(),
                new LoginResponse.UserSummary(
                        user.getId(),
                        user.getFullName(),
                        user.getEmail(),
                        account.getAccountNumber()
                )
        );
    }

    @Transactional(readOnly = true)
    public MeResponse me(AuthenticatedUser principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "UNAUTHORIZED",
                        "Unauthorized",
                        "Usuário autenticado não encontrado."
                ));

        Account account = accountRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "ACCOUNT_NOT_FOUND",
                        "Account Not Found",
                        "Conta não encontrada para o usuário."
                ));

        return new MeResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getCpf(),
                account.getAccountNumber()
        );
    }

    @Transactional
    public void logout(AuthenticatedUser principal) {
        RevokedToken revokedToken = new RevokedToken(
                principal.jti(),
                principal.expiresAt(),
                Instant.now()
        );
        revokedTokenRepository.save(revokedToken);

        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "AUTH_LOGOUT")) {
            log.info(
                    "User logged out and token revoked",
                    kv("userId", principal.userId()),
                    kv("outcome", "SUCCESS")
            );
        }
    }

    private String generateUniqueAccountNumber() {
        for (int attempt = 0; attempt < MAX_ACCOUNT_GENERATION_ATTEMPTS; attempt++) {
            int suffix = secureRandom.nextInt(1_000_000);
            String candidate = String.format("0001-%06d", suffix);
            if (!accountRepository.existsByAccountNumber(candidate)) {
                return candidate;
            }
        }
        throw new ApiException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "ACCOUNT_NUMBER_GENERATION_FAILED",
                "Account Number Generation Failed",
                "Não foi possível gerar um número de conta único."
        );
    }

    private void logFailure(String event, String userId, String reason, String message) {
        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", event)) {
            if (userId != null) {
                log.warn(
                        message,
                        kv("userId", userId),
                        kv("outcome", "FAILURE"),
                        kv("reason", reason)
                );
            } else {
                log.warn(
                        message,
                        kv("outcome", "FAILURE"),
                        kv("reason", reason)
                );
            }
        }
    }
}
