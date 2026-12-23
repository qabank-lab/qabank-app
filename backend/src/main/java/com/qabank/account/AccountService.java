package com.qabank.account;

import com.qabank.account.dto.AccountMeResponse;
import com.qabank.account.dto.DepositRequest;
import com.qabank.account.dto.DepositResponse;
import com.qabank.account.dto.TransactionItemResponse;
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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static net.logstash.logback.argument.StructuredArguments.kv;

@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);

    static final BigDecimal MIN_DEPOSIT_AMOUNT = new BigDecimal("0.01");
    static final BigDecimal MAX_DEPOSIT_AMOUNT = new BigDecimal("50000.00");
    static final int MAX_DESCRIPTION_LENGTH = 100;
    static final int DEFAULT_TRANSACTIONS_LIMIT = 10;
    static final int MIN_TRANSACTIONS_LIMIT = 1;
    static final int MAX_TRANSACTIONS_LIMIT = 50;

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public AccountService(
            UserRepository userRepository,
            AccountRepository accountRepository,
            TransactionRepository transactionRepository
    ) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public AccountMeResponse getMyAccount(AuthenticatedUser principal) {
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

        return new AccountMeResponse(
                account.getId(),
                account.getAccountNumber(),
                user.getFullName(),
                account.getBalance().setScale(2, RoundingMode.HALF_UP),
                account.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public TransactionListResponse listMyTransactions(AuthenticatedUser principal, Integer limit) {
        int resolvedLimit = (limit == null) ? DEFAULT_TRANSACTIONS_LIMIT : limit;
        if (resolvedLimit < MIN_TRANSACTIONS_LIMIT || resolvedLimit > MAX_TRANSACTIONS_LIMIT) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_LIMIT",
                    "Invalid Limit",
                    "O parâmetro limit deve estar entre 1 e 50."
            );
        }

        Account account = accountRepository.findByUserId(principal.userId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "ACCOUNT_NOT_FOUND",
                        "Account Not Found",
                        "Conta não encontrada para o usuário."
                ));

        Page<Transaction> page = transactionRepository.findByAccountIdOrderByCreatedAtDesc(
                account.getId(),
                PageRequest.of(0, resolvedLimit)
        );

        List<TransactionItemResponse> items = page.getContent().stream()
                .map(this::toItemResponse)
                .toList();

        return new TransactionListResponse(items, Math.toIntExact(page.getTotalElements()));
    }

    @Transactional
    public DepositResponse deposit(AuthenticatedUser principal, DepositRequest request) {
        if (request == null || request.amount() == null || request.amount().compareTo(MIN_DEPOSIT_AMOUNT) < 0) {
            logDepositFailure(principal.userId(), "INVALID_AMOUNT", "Deposit failed: amount must be at least 0.01");
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Validation Failed",
                    "Informe um valor maior que R$ 0,00."
            );
        }

        if (request.amount().stripTrailingZeros().scale() > 2) {
            logDepositFailure(principal.userId(), "INVALID_AMOUNT_SCALE", "Deposit failed: more than 2 decimal places");
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Validation Failed",
                    "O valor deve ter no máximo 2 casas decimais."
            );
        }

        if (request.amount().compareTo(MAX_DEPOSIT_AMOUNT) > 0) {
            logDepositFailure(principal.userId(), "DEPOSIT_LIMIT_EXCEEDED", "Deposit failed: amount exceeds maximum limit");
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "DEPOSIT_LIMIT_EXCEEDED",
                    "Deposit Limit Exceeded",
                    "O limite máximo por depósito é de R$ 50.000,00."
            );
        }

        String normalizedDescription = null;
        if (request.description() != null) {
            String trimmed = request.description().trim();
            if (!trimmed.isEmpty()) {
                normalizedDescription = trimmed;
            }
        }
        if (normalizedDescription != null && normalizedDescription.length() > MAX_DESCRIPTION_LENGTH) {
            logDepositFailure(principal.userId(), "DESCRIPTION_TOO_LONG", "Deposit failed: description exceeds 100 chars");
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Validation Failed",
                    "A descrição deve ter no máximo 100 caracteres."
            );
        }

        Account account = accountRepository.findByUserIdForUpdate(principal.userId())
                .orElseThrow(() -> {
                    logDepositFailure(principal.userId(), "ACCOUNT_NOT_FOUND", "Deposit failed: account not found");
                    return new ApiException(
                            HttpStatus.INTERNAL_SERVER_ERROR,
                            "ACCOUNT_NOT_FOUND",
                            "Account Not Found",
                            "Conta não encontrada para o usuário."
                    );
                });

        BigDecimal normalizedAmount = request.amount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal newBalance = account.credit(normalizedAmount);
        accountRepository.save(account);

        Transaction transaction = new Transaction(
                UUID.randomUUID().toString(),
                account.getId(),
                TransactionType.DEPOSIT,
                normalizedAmount,
                newBalance,
                normalizedDescription,
                Instant.now()
        );
        Transaction savedTransaction = transactionRepository.save(transaction);

        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "DEPOSIT_COMPLETED")) {
            log.info(
                    "Deposit completed successfully",
                    kv("outcome", "SUCCESS"),
                    kv("userId", principal.userId()),
                    kv("accountId", account.getId()),
                    kv("transactionId", savedTransaction.getId()),
                    kv("amount", normalizedAmount)
            );
        }

        return new DepositResponse(toItemResponse(savedTransaction), newBalance);
    }

    private TransactionItemResponse toItemResponse(Transaction transaction) {
        return new TransactionItemResponse(
                transaction.getId(),
                transaction.getType().name(),
                transaction.getAmount().setScale(2, RoundingMode.HALF_UP),
                transaction.getBalanceAfter().setScale(2, RoundingMode.HALF_UP),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }

    private void logDepositFailure(String userId, String reason, String message) {
        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "DEPOSIT_FAILED")) {
            log.warn(
                    message,
                    kv("outcome", "FAILURE"),
                    kv("userId", userId),
                    kv("reason", reason)
            );
        }
    }
}
