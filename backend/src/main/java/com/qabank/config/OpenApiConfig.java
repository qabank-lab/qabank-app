package com.qabank.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI qaBankOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("QA Bank Lab API")
                        .version("v1")
                        .description("API do QA Bank Lab — Sprint 1 (Autenticação, Sessão JWT e Conta)"))
                .components(new Components()
                        .addSecuritySchemes("BearerAuth", new SecurityScheme()
                                .name("BearerAuth")
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Informe o token JWT retornado em POST /api/v1/auth/login")));
    }
}
