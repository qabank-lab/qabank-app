package com.qabank.account.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.time.Instant;

@Schema(description = "Dados consolidados da conta do usuário autenticado")
public record AccountMeResponse(
        @Schema(description = "ID único da conta (UUID)", example = "550e8400-e29b-41d4-a716-446655440000")
        String id,

        @Schema(description = "Número da conta no formato agência-conta", example = "0001-376560")
        String accountNumber,

        @Schema(description = "Nome completo do titular", example = "Mariana Souza")
        String fullName,

        @Schema(description = "Saldo disponível com 2 casas decimais", example = "150.00")
        BigDecimal balance,

        @Schema(description = "Data/hora de abertura da conta (UTC)")
        Instant createdAt
) {
}
