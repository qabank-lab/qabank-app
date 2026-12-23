package com.qabank.account;

import com.qabank.account.dto.AccountMeResponse;
import com.qabank.account.dto.DepositRequest;
import com.qabank.account.dto.DepositResponse;
import com.qabank.account.dto.TransactionListResponse;
import com.qabank.account.entity.Transaction;
import com.qabank.account.entity.TransactionType;
import com.qabank.account.repository.TransactionRepository;
import com.qabank.auth.entity.Account;
import com.qabank.auth.entity.User;
import com.qabank.auth.repository.AccountRepository;
import com.qabank.auth.repository.UserRepository;
import com.qabank.exception.ApiException;
import com.qabank.security.AuthenticatedUser;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    private static Validator validator;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private TransactionRepository transactionRepository;

    private AccountService accountService;
    private AuthenticatedUser principal;
    private String userId;
    private String accountId;

    @BeforeAll
    static void setUpValidator() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            validator = factory.getValidator();
        }
    }

    @BeforeEach
    void setUp() {
        accountService = new AccountService(userRepository, accountRepository, transactionRepository);
        userId = UUID.randomUUID().toString();
        accountId = UUID.randomUUID().toString();
        principal = new AuthenticatedUser(
                userId,
                "mariana@qabank.com",
                UUID.randomUUID().toString(),
                Instant.now().plusSeconds(3600)
        );
    }

    @Test
    void getMyAccountShouldReturnAuthenticatedUserAccountDetails() {
        Instant now = Instant.now();
        User user = new User(userId, "Mariana Souza", "52998224725", "mariana@qabank.com", "hash", now, now);
        Account account = new Account(accountId, userId, "0001-376560", new BigDecimal("250.5"), now);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(accountRepository.findByUserId(userId)).thenReturn(Optional.of(account));

        AccountMeResponse response = accountService.getMyAccount(principal);

        assertEquals(accountId, response.id());
        assertEquals("0001-376560", response.accountNumber());
        assertEquals("Mariana Souza", response.fullName());
        assertEquals(new BigDecimal("250.50"), response.balance());
        assertEquals(now, response.createdAt());
    }

    @Test
    void getMyAccountShouldThrowUnauthorizedWhenUserNotFound() {
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> accountService.getMyAccount(principal));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("UNAUTHORIZED", ex.getErrorCode());
    }

    @Test
    void depositShouldCreditAccountWithPessimisticLockAndPersistTransaction() {
        Account account = new Account(accountId, userId, "0001-376560", new BigDecimal("100.00"), Instant.now());
        when(accountRepository.findByUserIdForUpdate(userId)).thenReturn(Optional.of(account));
        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        DepositResponse response = accountService.deposit(
                principal,
                new DepositRequest(new BigDecimal("150.00"), "  Depósito inicial  ")
        );

        verify(accountRepository).findByUserIdForUpdate(userId);
        verify(accountRepository, never()).findByUserId(any());

        ArgumentCaptor<Transaction> txCaptor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository).save(txCaptor.capture());

        Transaction savedTx = txCaptor.getValue();
        assertEquals(accountId, savedTx.getAccountId());
        assertEquals(TransactionType.DEPOSIT, savedTx.getType());
        assertEquals(new BigDecimal("150.00"), savedTx.getAmount());
        assertEquals(new BigDecimal("250.00"), savedTx.getBalanceAfter());
        assertEquals("Depósito inicial", savedTx.getDescription());
        assertNotNull(savedTx.getCreatedAt());

        assertEquals(new BigDecimal("250.00"), response.balance());
        assertEquals(new BigDecimal("250.00"), response.transaction().balanceAfter());
        assertEquals("DEPOSIT", response.transaction().type());
        assertEquals("Depósito inicial", response.transaction().description());
    }

    @Test
    void depositShouldAcceptMinimumAndMaximumBoundaryAmounts() {
        Account account = new Account(accountId, userId, "0001-376560", new BigDecimal("0.00"), Instant.now());
        when(accountRepository.findByUserIdForUpdate(userId)).thenReturn(Optional.of(account));
        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        DepositResponse minResponse = accountService.deposit(principal, new DepositRequest(new BigDecimal("0.01"), null));
        assertEquals(new BigDecimal("0.01"), minResponse.balance());
        assertNull(minResponse.transaction().description());

        DepositResponse maxResponse = accountService.deposit(principal, new DepositRequest(new BigDecimal("50000.00"), "Teto"));
        assertEquals(new BigDecimal("50000.01"), maxResponse.balance());
        assertEquals(new BigDecimal("50000.00"), maxResponse.transaction().amount());
    }

    @Test
    void depositShouldSaveBlankOrWhitespaceDescriptionAsNull() {
        Account account = new Account(accountId, userId, "0001-376560", new BigDecimal("0.00"), Instant.now());
        when(accountRepository.findByUserIdForUpdate(userId)).thenReturn(Optional.of(account));
        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        DepositResponse response = accountService.deposit(principal, new DepositRequest(new BigDecimal("30.00"), "    "));

        assertNull(response.transaction().description());
    }

    @Test
    void depositShouldRejectZeroNegativeNullAndExcessDecimalAmounts() {
        ApiException nullEx = assertThrows(ApiException.class, () -> accountService.deposit(principal, new DepositRequest(null, null)));
        assertEquals(HttpStatus.BAD_REQUEST, nullEx.getStatus());

        ApiException zeroEx = assertThrows(ApiException.class, () -> accountService.deposit(principal, new DepositRequest(BigDecimal.ZERO, null)));
        assertEquals(HttpStatus.BAD_REQUEST, zeroEx.getStatus());

        ApiException negativeEx = assertThrows(ApiException.class, () -> accountService.deposit(principal, new DepositRequest(new BigDecimal("-10.00"), null)));
        assertEquals(HttpStatus.BAD_REQUEST, negativeEx.getStatus());

        ApiException scaleEx = assertThrows(ApiException.class, () -> accountService.deposit(principal, new DepositRequest(new BigDecimal("10.123"), null)));
        assertEquals(HttpStatus.BAD_REQUEST, scaleEx.getStatus());

        verify(accountRepository, never()).findByUserIdForUpdate(any());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void depositShouldRejectAmountAboveMaximumLimitWithSpecificErrorCode() {
        ApiException ex = assertThrows(
                ApiException.class,
                () -> accountService.deposit(principal, new DepositRequest(new BigDecimal("50000.01"), "Acima"))
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("DEPOSIT_LIMIT_EXCEEDED", ex.getErrorCode());
        assertEquals("O limite máximo por depósito é de R$ 50.000,00.", ex.getMessage());
        verify(accountRepository, never()).findByUserIdForUpdate(any());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void depositShouldRejectDescriptionLongerThan100Characters() {
        String longDescription = "A".repeat(101);

        ApiException ex = assertThrows(
                ApiException.class,
                () -> accountService.deposit(principal, new DepositRequest(new BigDecimal("10.00"), longDescription))
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("VALIDATION_ERROR", ex.getErrorCode());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void listMyTransactionsShouldUseDefaultLimit10AndIsolateByAuthenticatedAccount() {
        Instant now = Instant.now();
        Account account = new Account(accountId, userId, "0001-376560", new BigDecimal("150.00"), now);
        Transaction tx = new Transaction(
                UUID.randomUUID().toString(),
                accountId,
                TransactionType.DEPOSIT,
                new BigDecimal("150.00"),
                new BigDecimal("150.00"),
                "Depósito inicial",
                now
        );

        when(accountRepository.findByUserId(userId)).thenReturn(Optional.of(account));
        when(transactionRepository.findByAccountIdOrderByCreatedAtDesc(eq(accountId), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(tx), PageRequest.of(0, 10), 1));

        TransactionListResponse response = accountService.listMyTransactions(principal, null);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(transactionRepository).findByAccountIdOrderByCreatedAtDesc(eq(accountId), pageableCaptor.capture());
        assertEquals(10, pageableCaptor.getValue().getPageSize());

        assertEquals(1, response.total());
        assertEquals(1, response.items().size());
        assertEquals("DEPOSIT", response.items().get(0).type());
        assertEquals(new BigDecimal("150.00"), response.items().get(0).amount());
        assertEquals(new BigDecimal("150.00"), response.items().get(0).balanceAfter());
    }

    @Test
    void listMyTransactionsShouldAcceptLimitBoundariesAndRejectOutOfRange() {
        Account account = new Account(accountId, userId, "0001-376560", new BigDecimal("0.00"), Instant.now());
        when(accountRepository.findByUserId(userId)).thenReturn(Optional.of(account));
        when(transactionRepository.findByAccountIdOrderByCreatedAtDesc(eq(accountId), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 1), 0));

        assertEquals(0, accountService.listMyTransactions(principal, 1).total());
        assertEquals(0, accountService.listMyTransactions(principal, 50).total());

        ApiException zeroEx = assertThrows(ApiException.class, () -> accountService.listMyTransactions(principal, 0));
        assertEquals(HttpStatus.BAD_REQUEST, zeroEx.getStatus());
        assertEquals("INVALID_LIMIT", zeroEx.getErrorCode());

        ApiException negativeEx = assertThrows(ApiException.class, () -> accountService.listMyTransactions(principal, -1));
        assertEquals(HttpStatus.BAD_REQUEST, negativeEx.getStatus());

        ApiException overEx = assertThrows(ApiException.class, () -> accountService.listMyTransactions(principal, 51));
        assertEquals(HttpStatus.BAD_REQUEST, overEx.getStatus());
    }

    @Test
    void depositRequestBeanValidationShouldRejectInvalidInputs() {
        Set<ConstraintViolation<DepositRequest>> nullAmount = validator.validate(new DepositRequest(null, null));
        assertTrue(nullAmount.stream().anyMatch(v -> v.getPropertyPath().toString().equals("amount")));

        Set<ConstraintViolation<DepositRequest>> zeroAmount = validator.validate(new DepositRequest(BigDecimal.ZERO, null));
        assertTrue(zeroAmount.stream().anyMatch(v -> v.getPropertyPath().toString().equals("amount")));

        Set<ConstraintViolation<DepositRequest>> negativeAmount = validator.validate(new DepositRequest(new BigDecimal("-0.01"), null));
        assertTrue(negativeAmount.stream().anyMatch(v -> v.getPropertyPath().toString().equals("amount")));

        Set<ConstraintViolation<DepositRequest>> threeDecimals = validator.validate(new DepositRequest(new BigDecimal("10.123"), null));
        assertTrue(threeDecimals.stream().anyMatch(v -> v.getPropertyPath().toString().equals("amount")));

        Set<ConstraintViolation<DepositRequest>> longDescription = validator.validate(new DepositRequest(new BigDecimal("10.00"), "X".repeat(101)));
        assertTrue(longDescription.stream().anyMatch(v -> v.getPropertyPath().toString().equals("description")));

        Set<ConstraintViolation<DepositRequest>> aboveBusinessLimit = validator.validate(new DepositRequest(new BigDecimal("50000.01"), "Valido"));
        assertTrue(aboveBusinessLimit.isEmpty(), "Business limit must be handled by AccountService to emit DEPOSIT_LIMIT_EXCEEDED");
    }
}
