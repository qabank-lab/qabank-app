package com.qabank.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;

@Schema(description = "Resposta do cadastro bem-sucedido com dados públicos e número da conta criada")
public record RegisterResponse(
        @Schema(description = "ID único do usuário (UUID)")
        String id,

        @Schema(description = "Nome completo do titular")
        String fullName,

        @Schema(description = "E-mail normalizado do usuário")
        String email,

        @Schema(description = "Número da conta digital criada automaticamente", example = "0001-123456")
        String accountNumber,

        @Schema(description = "Data/hora UTC da criação do cadastro")
        Instant createdAt
) {
}
