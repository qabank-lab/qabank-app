package com.qabank.exception;

import com.qabank.observability.CorrelationIdFilter;
import com.qabank.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.net.URI;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import static net.logstash.logback.argument.StructuredArguments.kv;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ProblemDetail handleApiException(
            ApiException ex,
            HttpServletRequest request
    ) {
        return buildProblemDetail(
                ex.getStatus(),
                ex.getTitle(),
                ex.getMessage() != null ? ex.getMessage() : ex.getTitle(),
                ex.getErrorCode(),
                request
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidationException(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        ProblemDetail problem = buildProblemDetail(
                HttpStatus.BAD_REQUEST,
                "Validation Failed",
                "Um ou mais campos estão inválidos.",
                "VALIDATION_ERROR",
                request
        );

        Map<String, String> fieldErrors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(err -> {
            String message = err.getDefaultMessage() != null ? err.getDefaultMessage() : "Valor inválido.";
            fieldErrors.putIfAbsent(err.getField(), message);
        });

        if (request.getRequestURI() != null && request.getRequestURI().endsWith("/deposits")) {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            String userId = null;
            if (authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user) {
                userId = user.userId();
            }
            try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "DEPOSIT_FAILED")) {
                if (userId != null) {
                    log.warn(
                            "Deposit validation failed",
                            kv("outcome", "FAILURE"),
                            kv("userId", userId),
                            kv("reason", "VALIDATION_ERROR")
                    );
                } else {
                    log.warn(
                            "Deposit validation failed",
                            kv("outcome", "FAILURE"),
                            kv("reason", "VALIDATION_ERROR")
                    );
                }
            }
        }

        problem.setProperty("errors", fieldErrors);
        return problem;
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(
            MethodArgumentTypeMismatchException ex,
            HttpServletRequest request
    ) {
        String message = String.format("Parâmetro '%s' inválido.", ex.getName());
        return buildProblemDetail(
                HttpStatus.BAD_REQUEST,
                "Bad Request",
                message,
                "INVALID_ARGUMENT",
                request
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleMalformedRequest(
            HttpMessageNotReadableException ex,
            HttpServletRequest request
    ) {
        return buildProblemDetail(
                HttpStatus.BAD_REQUEST,
                "Malformed Request",
                "Corpo da requisição inválido ou malformado.",
                "MALFORMED_REQUEST",
                request
        );
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ProblemDetail handleNoResourceFound(
            NoResourceFoundException ex,
            HttpServletRequest request
    ) {
        return buildProblemDetail(
                HttpStatus.NOT_FOUND,
                "Resource Not Found",
                "The requested resource could not be found.",
                "RESOURCE_NOT_FOUND",
                request
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleIllegalArgument(
            IllegalArgumentException ex,
            HttpServletRequest request
    ) {
        return buildProblemDetail(
                HttpStatus.BAD_REQUEST,
                "Bad Request",
                ex.getMessage() != null ? ex.getMessage() : "Invalid request parameter.",
                "INVALID_ARGUMENT",
                request
        );
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleGenericException(
            Exception ex,
            HttpServletRequest request
    ) {
        try (MDC.MDCCloseable ignored = MDC.putCloseable("event", "UNHANDLED_EXCEPTION")) {
            log.error("Unhandled exception while processing request {}: {}", request.getRequestURI(), ex.getMessage(), ex);
        }

        return buildProblemDetail(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal Server Error",
                "An unexpected error occurred while processing your request.",
                "INTERNAL_SERVER_ERROR",
                request
        );
    }

    private ProblemDetail buildProblemDetail(
            HttpStatus status,
            String title,
            String detail,
            String errorCode,
            HttpServletRequest request
    ) {
        String requestId = MDC.get(CorrelationIdFilter.REQUEST_ID_MDC_KEY);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setType(URI.create("https://qabank.local/errors/" + errorCode.toLowerCase().replace('_', '-')));
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("errorCode", errorCode);
        problem.setProperty("requestId", requestId != null ? requestId : "none");
        problem.setProperty("timestamp", Instant.now().toString());
        return problem;
    }
}
