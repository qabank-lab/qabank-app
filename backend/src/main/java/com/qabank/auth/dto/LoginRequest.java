package com.qabank.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.util.Locale;

@Schema(description = "Credenciais de acesso para login")
public record LoginRequest(
        @Schema(description = "E-mail cadastrado", example = "mariana.souza@qabank.com")
        @NotBlank(message = "Informe seu e-mail.")
        @Email(message = "Digite um e-mail válido.")
        String email,

        @Schema(description = "Senha da conta", example = "Senha123")
        @NotBlank(message = "Informe sua senha.")
        String password
) {
    public LoginRequest {
        email = email != null ? email.trim().toLowerCase(Locale.ROOT) : null;
    }
}
