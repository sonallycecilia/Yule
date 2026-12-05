package com.yule.auth

import com.yule.common.security.userId
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirements
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/auth")
@Tag(name = "Autenticação")
class AuthController(private val auth: AuthService) {

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirements
    @Operation(summary = "Cria uma conta e já devolve os tokens")
    fun register(@Valid @RequestBody req: RegisterRequest) = auth.register(req)

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Entra com e-mail e senha")
    fun login(@Valid @RequestBody req: LoginRequest) = auth.login(req)

    @PostMapping("/refresh")
    @SecurityRequirements
    @Operation(summary = "Troca o refresh token por um par novo de tokens")
    fun refresh(@Valid @RequestBody req: RefreshRequest) = auth.refresh(req.refreshToken)

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @SecurityRequirements
    @Operation(summary = "Invalida o refresh token")
    fun logout(@Valid @RequestBody req: RefreshRequest) = auth.logout(req.refreshToken)

    @GetMapping("/me")
    @Operation(summary = "Dados do usuário dono do token")
    fun me(@AuthenticationPrincipal jwt: Jwt) = auth.me(jwt.userId)
}
