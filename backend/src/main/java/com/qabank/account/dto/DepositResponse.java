package com.qabank.account.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;

@Schema(description = "Resultado da operação de depósito")
public record DepositResponse(
        @Schema(description = "Transação registrada")
        TransactionItemResponse transaction,

        @Schema(description = "Saldo atualizado da conta com 2 casas decimais", example = "150.00")
        BigDecimal balance
) {
}
