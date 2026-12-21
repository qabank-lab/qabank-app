package com.qabank.system;

import com.qabank.observability.CorrelationIdFilter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.Map;

@Service
public class SystemStatusService {

    private static final Logger log = LoggerFactory.getLogger(SystemStatusService.class);
    private static final String STATUS_UP = "UP";
    private static final String STATUS_DOWN = "DOWN";

    private final JdbcTemplate jdbcTemplate;
    private final RestClient externalGatewayRestClient;

    public SystemStatusService(JdbcTemplate jdbcTemplate, RestClient externalGatewayRestClient) {
        this.jdbcTemplate = jdbcTemplate;
        this.externalGatewayRestClient = externalGatewayRestClient;
    }

    public SystemStatusResponse checkSystemStatus() {
        String requestId = MDC.get(CorrelationIdFilter.REQUEST_ID_MDC_KEY);
        if (requestId == null || requestId.isBlank()) {
            requestId = "none";
        }

        String databaseStatus = checkDatabase();
        String externalGatewayStatus = checkExternalGateway(requestId);

        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "SYSTEM_STATUS_CHECKED")) {
            log.info(
                    "System status checked: backend={}, database={}, externalGateway={}",
                    STATUS_UP,
                    databaseStatus,
                    externalGatewayStatus
            );
        }

        return new SystemStatusResponse(
                STATUS_UP,
                databaseStatus,
                externalGatewayStatus,
                requestId,
                Instant.now()
        );
    }

    private String checkDatabase() {
        try {
            String value = jdbcTemplate.queryForObject(
                    "SELECT meta_value FROM system_metadata WHERE meta_key = 'setup_stage'",
                    String.class
            );
            if (value != null && !value.isBlank()) {
                return STATUS_UP;
            }
            try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "DATABASE_CHECK_FAILED")) {
                log.error("Database metadata verification returned empty value");
            }
            return STATUS_DOWN;
        } catch (Exception ex) {
            try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "DATABASE_CHECK_FAILED")) {
                log.error("Database connectivity check failed: {}", ex.getMessage());
            }
            return STATUS_DOWN;
        }
    }

    private String checkExternalGateway(String requestId) {
        try {
            ResponseEntity<Map<String, Object>> response = externalGatewayRestClient
                    .get()
                    .uri("/health")
                    .header(CorrelationIdFilter.REQUEST_ID_HEADER, requestId)
                    .retrieve()
                    .toEntity(new ParameterizedTypeReference<>() {});

            Map<String, Object> body = response.getBody();
            boolean isHealthy = response.getStatusCode().is2xxSuccessful()
                    && body != null
                    && STATUS_UP.equalsIgnoreCase(String.valueOf(body.get("status")));

            if (isHealthy) {
                return STATUS_UP;
            }

            try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "EXTERNAL_GATEWAY_CHECK_FAILED")) {
                log.error("External gateway returned unexpected health response: status={}", response.getStatusCode());
            }
            return STATUS_DOWN;
        } catch (Exception ex) {
            try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "EXTERNAL_GATEWAY_CHECK_FAILED")) {
                log.error("External gateway health check failed: {}", ex.getMessage());
            }
            return STATUS_DOWN;
        }
    }
}
