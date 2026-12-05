package com.yule.auth

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.Instant
import java.util.UUID

data class RegisterRequest(
    @field:NotBlank @field:Email @field:Size(max = 254) val email: String,
    @field:Size(min = 8, max = 72, message = "deve ter entre 8 e 72 caracteres") val password: String,
    @field:NotBlank @field:Size(max = 80) val displayName: String,
)

data class LoginRequest(
    @field:NotBlank @field:Email val email: String,
    @field:NotBlank val password: String,
)

data class RefreshRequest(@field:NotBlank val refreshToken: String)

data class UserResponse(val id: UUID, val email: String, val displayName: String, val createdAt: Instant)

data class TokenResponse(
    /** JWT para o cabeçalho `Authorization: Bearer ...` de todas as outras chamadas. */
    val accessToken: String,
    /** Token opaco para pedir um novo access token em `POST /auth/refresh`. Use uma vez só. */
    val refreshToken: String,
    val tokenType: String = "Bearer",
    /** Validade do access token em segundos. */
    val expiresIn: Long,
    val user: UserResponse,
)
