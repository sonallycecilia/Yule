package com.yule.common.security

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.oauth2.jose.jws.MacAlgorithm
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.JwtValidators
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.security.web.SecurityFilterChain
import org.springframework.web.cors.CorsConfiguration
import org.springframework.web.cors.CorsConfigurationSource
import org.springframework.web.cors.UrlBasedCorsConfigurationSource
import tools.jackson.databind.json.JsonMapper
import javax.crypto.SecretKey
import javax.crypto.spec.SecretKeySpec

/**
 * Segurança padrão de todos os serviços:
 * - sem sessão (stateless); cada requisição traz `Authorization: Bearer <access token>`;
 * - o token é um JWT HS256 emitido pelo auth-service e validado aqui com o segredo compartilhado `yule.jwt.secret`;
 * - rotas em `yule.security.public-paths` não exigem token;
 * - rotas em `yule.security.protected-paths` exigem token mesmo que um padrão público as cubra
 *   (ex.: `/sabbats/{slug}` é público, mas `/sabbats/notes` não).
 */
@Configuration
class SecurityConfig(
    @Value("\${yule.jwt.secret}") private val secret: String,
    @Value("\${yule.security.public-paths:}") private val publicPaths: List<String>,
    @Value("\${yule.security.protected-paths:}") private val protectedPaths: List<String>,
    // Origens de outro domínio que podem chamar a API pelo navegador (ex.: o site no GitHub Pages).
    // Vazio = só a mesma origem (o site servido pelo próprio gateway), que é o padrão local.
    @Value("\${yule.cors.allowed-origins:\${CORS_ALLOWED_ORIGINS:}}") private val corsOrigins: List<String>,
) {
    init {
        require(secret.toByteArray().size >= 32) { "yule.jwt.secret precisa ter pelo menos 32 bytes" }
    }

    @Bean
    fun jwtSecretKey(): SecretKey {
        // O segredo padrão está escrito no código (público no git): serve só para desenvolvimento.
        // Com ele, quem leu o repositório consegue forjar tokens de qualquer usuário.
        if (secret.startsWith("dev-only-")) {
            LoggerFactory.getLogger(SecurityConfig::class.java).warn(
                "*** JWT_SECRET de desenvolvimento em uso. Defina JWT_SECRET no .env antes de expor o Yule fora do seu computador. ***",
            )
        }
        return SecretKeySpec(secret.toByteArray(), "HmacSHA256")
    }

    @Bean
    fun jwtDecoder(key: SecretKey): JwtDecoder =
        NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build().apply {
            setJwtValidator(JwtValidators.createDefaultWithIssuer(JWT_ISSUER))
        }

    @Bean
    fun securityFilterChain(http: HttpSecurity): SecurityFilterChain {
        val open = DOCS_AND_HEALTH + publicPaths.filter { it.isNotBlank() }
        val closed = protectedPaths.filter { it.isNotBlank() }
        http
            .cors { it.configurationSource(corsSource()) }
            .csrf { it.disable() }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests {
                // A primeira regra que casa vence: as protegidas vêm antes das públicas.
                if (closed.isNotEmpty()) it.requestMatchers(*closed.toTypedArray()).authenticated()
                it.requestMatchers(*open.toTypedArray()).permitAll()
                it.anyRequest().authenticated()
            }
            .oauth2ResourceServer { rs ->
                rs.jwt { }
                rs.authenticationEntryPoint(unauthorized)
            }
            .exceptionHandling { it.authenticationEntryPoint(unauthorized) }
        return http.build()
    }

    /**
     * CORS só para as origens listadas. A sessão vai no cabeçalho Authorization (não em cookie),
     * então não há `allowCredentials`. Sem origens configuradas, nenhuma origem externa é aceita.
     */
    private fun corsSource(): CorsConfigurationSource {
        val origins = corsOrigins.map { it.trim().removeSuffix("/") }.filter { it.isNotBlank() }
        val source = UrlBasedCorsConfigurationSource()
        if (origins.isNotEmpty()) {
            source.registerCorsConfiguration(
                "/**",
                CorsConfiguration().apply {
                    allowedOrigins = origins
                    allowedMethods = listOf("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                    allowedHeaders = listOf("Authorization", "Content-Type", "Accept", "Accept-Language")
                    exposedHeaders = listOf("Location")
                    maxAge = 3600
                },
            )
        }
        return source
    }

    /** 401 no mesmo formato (Problem Details, RFC 9457) dos outros erros da API. */
    private val unauthorized = AuthenticationEntryPoint { request, response, _ ->
        val problem = linkedMapOf(
            "detail" to "Envie um access token válido no cabeçalho Authorization: Bearer <token>.",
            "instance" to request.requestURI,
            "status" to HttpStatus.UNAUTHORIZED.value(),
            "title" to "Não autenticado",
        )
        response.status = HttpStatus.UNAUTHORIZED.value()
        response.contentType = MediaType.APPLICATION_PROBLEM_JSON_VALUE
        response.characterEncoding = "UTF-8"
        response.writer.write(mapper.writeValueAsString(problem))
    }

    companion object {
        const val JWT_ISSUER = "yule-auth"
        private val mapper = JsonMapper.builder().build()
        private val DOCS_AND_HEALTH = listOf(
            "/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/error",
        )
    }
}
