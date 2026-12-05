package com.yule.common.openapi

import io.swagger.v3.oas.models.Components
import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Info
import io.swagger.v3.oas.models.security.SecurityRequirement
import io.swagger.v3.oas.models.security.SecurityScheme
import io.swagger.v3.oas.models.servers.Server
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

/**
 * Swagger de cada serviço. O servidor declarado é `/api`, porque as chamadas de teste
 * ("Try it out") passam pelo gateway em http://localhost:8080/api/...
 */
@Configuration
class OpenApiConfig(
    @Value("\${spring.application.name}") private val name: String,
    @Value("\${yule.openapi.description:}") private val description: String,
) {
    @Bean
    fun openApi(): OpenAPI = OpenAPI()
        .info(Info().title("Yule — $name").version("v1").description(description))
        .servers(listOf(Server().url("/api").description("Gateway")))
        .components(
            Components().addSecuritySchemes(
                BEARER,
                SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT"),
            ),
        )
        .addSecurityItem(SecurityRequirement().addList(BEARER))

    private companion object {
        const val BEARER = "bearerAuth"
    }
}
