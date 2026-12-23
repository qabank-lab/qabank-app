package com.qabank.account.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Schema(description = "Dados para realização de depósito na conta autenticada")
public record DepositRequest(
        @Schema(description = "Valor do depósito em reais (mínimo 0.01, máximo 50000.00)", example = "150.00")
        @NotNull(message = "Informe o valor do depósito.")
        @DecimalMin(value = "0.01", message = "Informe um valor maior que R$ 0,00.")
        @Digits(integer = 13, fraction = 2, message = "O valor deve ter no máximo 2 casas decimais.")
        BigDecimal amount,

        @Schema(description = "Descrição opcional do depósito (até 100 caracteres)", example = "Depósito inicial", nullable = true)
        @Size(max = 100, message = "A descrição deve ter no máximo 100 caracteres.")
        String description
) {
    public DepositRequest {
        if (description != null) {
            String trimmed = description.trim();
            description = trimmed.isEmpty() ? null : trimmed;
        }
    }
}
