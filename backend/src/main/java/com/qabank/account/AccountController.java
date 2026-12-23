package com.qabank.account;

import com.qabank.account.dto.AccountMeResponse;
import com.qabank.account.dto.DepositRequest;
import com.qabank.account.dto.DepositResponse;
import com.qabank.account.dto.TransactionListResponse;
import com.qabank.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/accounts")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Accounts", description = "Consulta de saldo, últimas movimentações e depósito na conta autenticada")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping(value = "/me", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Obter dados e saldo da conta autenticada",
            description = "Retorna identificador, número da conta, nome do titular, saldo atualizado e data de criação."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Conta encontrada com sucesso",
                    content = @Content(schema = @Schema(implementation = AccountMeResponse.class))),
            @ApiResponse(responseCode = "401", description = "Token ausente, inválido, expirado ou revogado (RFC 7807)",
                    content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    })
    public ResponseEntity<AccountMeResponse> getMyAccount(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ResponseEntity.ok(accountService.getMyAccount(principal));
    }

    @GetMapping(value = "/me/transactions", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Listar últimas movimentações da conta autenticada",
            description = "Retorna as movimentações ordenadas por data de criação decrescente. Limite padrão 10 (aceita de 1 a 50)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Movimentações retornadas com sucesso",
                    content = @Content(schema = @Schema(implementation = TransactionListResponse.class))),
            @ApiResponse(responseCode = "400", description = "Parâmetro limit inválido (RFC 7807)",
                    content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class))),
            @ApiResponse(responseCode = "401", description = "Token ausente, inválido, expirado ou revogado (RFC 7807)",
                    content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    })
    public ResponseEntity<TransactionListResponse> listMyTransactions(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Parameter(description = "Quantidade máxima de itens retornados (1 a 50)", example = "10")
            @RequestParam(name = "limit", required = false, defaultValue = "10") Integer limit
    ) {
        return ResponseEntity.ok(accountService.listMyTransactions(principal, limit));
    }

    @PostMapping(
            value = "/me/deposits",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    @Operation(
            summary = "Realizar depósito na conta autenticada",
            description = "Credita valor entre R$ 0,01 e R$ 50.000,00 com lock pessimista em banco e registra a transação do tipo DEPOSIT."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Depósito realizado com sucesso",
                    content = @Content(schema = @Schema(implementation = DepositResponse.class))),
            @ApiResponse(responseCode = "400", description = "Erro de validação ou limite excedido (RFC 7807)",
                    content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class))),
            @ApiResponse(responseCode = "401", description = "Token ausente, inválido, expirado ou revogado (RFC 7807)",
                    content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    })
    public ResponseEntity<DepositResponse> deposit(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Valid @RequestBody DepositRequest request
    ) {
        DepositResponse response = accountService.deposit(principal, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
