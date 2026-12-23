package com.qabank.auth;

import com.qabank.auth.dto.LoginRequest;
import com.qabank.auth.dto.LoginResponse;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private RevokedTokenRepository revokedTokenRepository;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService("test-jwt-secret-key-with-more-than-32-bytes-for-hs256", 3600);
        authService = new AuthService(
                userRepository,
                accountRepository,
                revokedTokenRepository,
                new CpfValidator(),
                passwordEncoder,
                jwtService
        );
    }

    @Test
    void registerShouldCreateUserAndAccountWithZeroBalance() {
        RegisterRequest request = new RegisterRequest(
                "  Mariana Souza  ",
                "529.982.247-25",
                "  Mariana@QABank.COM ",
                "Senha123",
                true
        );

        when(userRepository.existsByCpf("52998224725")).thenReturn(false);
        when(userRepository.existsByEmail("mariana@qabank.com")).thenReturn(false);
        when(accountRepository.existsByAccountNumber(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        RegisterResponse response = authService.register(request);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        ArgumentCaptor<Account> accountCaptor = ArgumentCaptor.forClass(Account.class);
        verify(userRepository).save(userCaptor.capture());
        verify(accountRepository).save(accountCaptor.capture());

        User savedUser = userCaptor.getValue();
        Account savedAccount = accountCaptor.getValue();

        assertEquals("Mariana Souza", savedUser.getFullName());
        assertEquals("52998224725", savedUser.getCpf());
        assertEquals("mariana@qabank.com", savedUser.getEmail());
        assertNotEquals("Senha123", savedUser.getPasswordHash());
        assertTrue(passwordEncoder.matches("Senha123", savedUser.getPasswordHash()));
        assertNotNull(savedUser.getTermsAcceptedAt());

        assertEquals(savedUser.getId(), savedAccount.getUserId());
        assertTrue(savedAccount.getAccountNumber().matches("^0001-\\d{6}$"));
        assertEquals(new BigDecimal("0.00"), savedAccount.getBalance());

        assertEquals(savedUser.getId(), response.id());
        assertEquals("mariana@qabank.com", response.email());
        assertEquals(savedAccount.getAccountNumber(), response.accountNumber());
        assertNotNull(response.createdAt());
    }

    @Test
    void registerShouldRejectInvalidCpf() {
        RegisterRequest request = new RegisterRequest(
                "Mariana Souza",
                "000.000.000-00",
                "mariana@qabank.com",
                "Senha123",
                true
        );

        ApiException ex = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("INVALID_CPF", ex.getErrorCode());
        verify(userRepository, never()).save(any());
        verify(accountRepository, never()).save(any());
    }

    @Test
    void registerShouldRejectDuplicateCpf() {
        RegisterRequest request = new RegisterRequest(
                "Mariana Souza",
                "529.982.247-25",
                "mariana@qabank.com",
                "Senha123",
                true
        );

        when(userRepository.existsByCpf("52998224725")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CPF_ALREADY_EXISTS", ex.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void registerShouldRejectDuplicateEmail() {
        RegisterRequest request = new RegisterRequest(
                "Mariana Souza",
                "529.982.247-25",
                "mariana@qabank.com",
                "Senha123",
                true
        );

        when(userRepository.existsByCpf("52998224725")).thenReturn(false);
        when(userRepository.existsByEmail("mariana@qabank.com")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> authService.register(request));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("EMAIL_ALREADY_EXISTS", ex.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginShouldReturnBearerTokenWhenCredentialsAreValid() {
        Instant now = Instant.now();
        String userId = UUID.randomUUID().toString();
        User user = new User(
                userId,
                "Mariana Souza",
                "52998224725",
                "mariana@qabank.com",
                passwordEncoder.encode("Senha123"),
                now,
                now
        );
        Account account = new Account(
                UUID.randomUUID().toString(),
                userId,
                "0001-123456",
                new BigDecimal("0.00"),
                now
        );

        when(userRepository.findByEmail("mariana@qabank.com")).thenReturn(Optional.of(user));
        when(accountRepository.findByUserId(userId)).thenReturn(Optional.of(account));

        LoginResponse response = authService.login(new LoginRequest("  Mariana@QABank.com ", "Senha123"));

        assertNotNull(response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals(3600, response.expiresIn());
        assertEquals(userId, response.user().id());
        assertEquals("0001-123456", response.user().accountNumber());
    }

    @Test
    void loginShouldFailWhenPasswordIsWrong() {
        Instant now = Instant.now();
        String userId = UUID.randomUUID().toString();
        User user = new User(
                userId,
                "Mariana Souza",
                "52998224725",
                "mariana@qabank.com",
                passwordEncoder.encode("Senha123"),
                now,
                now
        );

        when(userRepository.findByEmail("mariana@qabank.com")).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(
                ApiException.class,
                () -> authService.login(new LoginRequest("mariana@qabank.com", "Errada999"))
        );

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("INVALID_CREDENTIALS", ex.getErrorCode());
        assertEquals("E-mail ou senha inválidos.", ex.getMessage());
    }

    @Test
    void loginShouldFailWhenEmailNotFound() {
        when(userRepository.findByEmail("desconhecido@qabank.com")).thenReturn(Optional.empty());

        ApiException ex = assertThrows(
                ApiException.class,
                () -> authService.login(new LoginRequest("desconhecido@qabank.com", "Senha123"))
        );

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("INVALID_CREDENTIALS", ex.getErrorCode());
    }

    @Test
    void logoutShouldPersistRevokedToken() {
        String jti = UUID.randomUUID().toString();
        String userId = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plusSeconds(3600);
        AuthenticatedUser principal = new AuthenticatedUser(userId, "mariana@qabank.com", jti, expiresAt);

        authService.logout(principal);

        ArgumentCaptor<RevokedToken> captor = ArgumentCaptor.forClass(RevokedToken.class);
        verify(revokedTokenRepository).save(captor.capture());

        RevokedToken saved = captor.getValue();
        assertEquals(jti, saved.getJti());
        assertEquals(expiresAt, saved.getExpiresAt());
        assertNotNull(saved.getRevokedAt());
    }
}
