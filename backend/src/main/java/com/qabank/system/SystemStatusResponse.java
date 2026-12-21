package com.qabank.system;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;

@Schema(description = "Status de conectividade dos componentes essenciais do ambiente QA Bank Lab")
public record SystemStatusResponse(
        @Schema(description = "Status do serviço Backend", example = "UP", allowableValues = {"UP", "DOWN"})
        String backend,

        @Schema(description = "Status da conectividade real com o MySQL", example = "UP", allowableValues = {"UP", "DOWN"})
        String database,

        @Schema(description = "Status da conectividade com o Gateway Externo (WireMock)", example = "UP", allowableValues = {"UP", "DOWN"})
        String externalGateway,

        @Schema(description = "Identificador de correlação da requisição (X-Request-Id)", example = "550e8400-e29b-41d4-a716-446655440000")
        String requestId,

        @Schema(description = "Instante UTC da verificação", example = "2026-12-19T22:00:00Z")
        Instant timestamp
) {
}
