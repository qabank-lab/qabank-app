package com.qabank.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Locale;

@Schema(description = "Dados para cadastro de novo usuário e abertura automática de conta")
public record RegisterRequest(
        @Schema(description = "Nome completo do titular", example = "Mariana Souza")
        @NotBlank(message = "Informe seu nome completo.")
        @Size(min = 3, max = 120, message = "O nome deve ter entre 3 e 120 caracteres.")
        String fullName,

        @Schema(description = "CPF com ou sem máscara (11 dígitos)", example = "529.982.247-25")
        @NotBlank(message = "Informe seu CPF.")
        String cpf,

        @Schema(description = "E-mail único do usuário", example = "mariana.souza@qabank.com")
        @NotBlank(message = "Informe seu e-mail.")
        @Email(message = "Digite um e-mail válido.")
        @Size(max = 150, message = "O e-mail deve ter no máximo 150 caracteres.")
        String email,

        @Schema(description = "Senha forte (mínimo 8 caracteres, ao menos 1 letra e 1 número)", example = "Senha123")
        @NotBlank(message = "Crie uma senha.")
        @Size(min = 8, max = 128, message = "A senha deve ter no mínimo 8 caracteres.")
        @Pattern(regexp = "^(?=.*[A-Za-zÀ-ÿ])(?=.*\\d).+$", message = "A senha deve conter pelo menos 1 letra e 1 número.")
        String password,

        @Schema(description = "Aceite obrigatório dos Termos de Uso", example = "true")
        @NotNull(message = "Aceite os Termos de Uso para criar sua conta.")
        @AssertTrue(message = "Aceite os Termos de Uso para criar sua conta.")
        Boolean termsAccepted
) {
    public RegisterRequest {
        fullName = fullName != null ? fullName.trim() : null;
        email = email != null ? email.trim().toLowerCase(Locale.ROOT) : null;
    }
}
