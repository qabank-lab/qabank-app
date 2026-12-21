package com.qabank.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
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
                        .description("API do QA Bank Lab — Etapa SETUP (Walking Skeleton)"));
    }
}
