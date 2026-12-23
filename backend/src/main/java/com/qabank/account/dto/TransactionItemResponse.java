package com.qabank.account.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.time.Instant;

@Schema(description = "Item de movimentação financeira da conta")
public record TransactionItemResponse(
        @Schema(description = "ID único da transação (UUID)")
        String id,

        @Schema(description = "Tipo da movimentação", example = "DEPOSIT")
        String type,

        @Schema(description = "Valor da movimentação com 2 casas decimais", example = "150.00")
        BigDecimal amount,

        @Schema(description = "Saldo da conta imediatamente após a movimentação", example = "150.00")
        BigDecimal balanceAfter,

        @Schema(description = "Descrição opcional da movimentação", example = "Depósito inicial", nullable = true)
        String description,

        @Schema(description = "Data/hora de registro da movimentação (UTC)")
        Instant createdAt
) {
}
