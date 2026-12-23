package com.qabank.account.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Lista paginada de últimas movimentações da conta")
public record TransactionListResponse(
        @Schema(description = "Movimentações ordenadas da mais recente para a mais antiga")
        List<TransactionItemResponse> items,

        @Schema(description = "Total de movimentações registradas na conta", example = "1")
        int total
) {
}
