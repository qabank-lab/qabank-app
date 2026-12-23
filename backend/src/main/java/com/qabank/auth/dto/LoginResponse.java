package com.qabank.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Resposta do login com token JWT Bearer e resumo da conta")
public record LoginResponse(
        @Schema(description = "Token JWT assinado em HS256")
        String accessToken,

        @Schema(description = "Tipo do token", example = "Bearer")
        String tokenType,

        @Schema(description = "Tempo de expiração em segundos", example = "3600")
        long expiresIn,

        @Schema(description = "Dados resumidos do usuário autenticado")
        UserSummary user
) {
    public record UserSummary(
            String id,
            String fullName,
            String email,
            String accountNumber
    ) {
    }
}
