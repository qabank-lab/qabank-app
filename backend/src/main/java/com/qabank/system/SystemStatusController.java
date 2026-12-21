package com.qabank.system;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/system")
@Tag(name = "System", description = "Endpoints de verificação da infraestrutura do ambiente")
public class SystemStatusController {

    private final SystemStatusService systemStatusService;

    public SystemStatusController(SystemStatusService systemStatusService) {
        this.systemStatusService = systemStatusService;
    }

    @GetMapping(value = "/status", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            summary = "Verifica conectividade ponta a ponta",
            description = "Valida a saúde do Backend, a conectividade real com o MySQL (tabela system_metadata) e a comunicação com o WireMock (/health)."
    )
    @ApiResponse(
            responseCode = "200",
            description = "Status consolidado do ambiente retornado com sucesso",
            content = @Content(schema = @Schema(implementation = SystemStatusResponse.class))
    )
    public ResponseEntity<SystemStatusResponse> getSystemStatus() {
        return ResponseEntity.ok(systemStatusService.checkSystemStatus());
    }
}
