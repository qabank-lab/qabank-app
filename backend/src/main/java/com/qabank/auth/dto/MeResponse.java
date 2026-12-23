package com.qabank.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Dados do usuário autenticado e sua conta vinculada")
public record MeResponse(
        String id,
        String fullName,
        String email,
        String cpf,
        String accountNumber
) {
}
