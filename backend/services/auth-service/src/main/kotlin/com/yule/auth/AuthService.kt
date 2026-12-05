package com.yule.auth

import com.yule.auth.token.RefreshTokenRepository
import com.yule.auth.token.TokenService
import com.yule.auth.user.User
import com.yule.auth.user.UserRepository
import com.yule.common.web.ConflictException
import com.yule.common.web.NotFoundException
import com.yule.common.web.UnauthorizedException
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.util.UUID

@Service
class AuthService(
    private val users: UserRepository,
    private val refreshTokens: RefreshTokenRepository,
    private val tokens: TokenService,
) {
    private val passwords = BCryptPasswordEncoder()

    @Transactional
    fun register(req: RegisterRequest): TokenResponse {
        val email = req.email.trim().lowercase()
        if (users.existsByEmail(email)) throw ConflictException("Já existe uma conta com este e-mail.")
        val hash = requireNotNull(passwords.encode(req.password))
        val user = users.save(User(email = email, passwordHash = hash, displayName = req.displayName.trim()))
        return respond(user)
    }

    @Transactional
    fun login(req: LoginRequest): TokenResponse {
        val user = users.findByEmail(req.email.trim().lowercase())
        if (user == null || !passwords.matches(req.password, user.passwordHash)) {
            throw UnauthorizedException("E-mail ou senha incorretos.")
        }
        return respond(user)
    }

    /** Troca um refresh token válido por um par novo (rotação: o antigo deixa de valer). */
    @Transactional
    fun refresh(refreshToken: String): TokenResponse {
        val stored = refreshTokens.findByTokenHash(TokenService.hash(refreshToken))
        if (stored == null || !stored.isActive()) throw UnauthorizedException("Refresh token inválido ou expirado. Faça login de novo.")
        stored.revokedAt = Instant.now()
        val user = users.findById(stored.userId).orElseThrow { UnauthorizedException("Usuário não existe mais.") }
        return respond(user)
    }

    @Transactional
    fun logout(refreshToken: String) {
        refreshTokens.findByTokenHash(TokenService.hash(refreshToken))?.takeIf { it.revokedAt == null }?.revokedAt = Instant.now()
    }

    fun me(userId: UUID): UserResponse =
        users.findById(userId).map(::toResponse).orElseThrow { NotFoundException("Usuário não encontrado.") }

    private fun respond(user: User): TokenResponse {
        val issued = tokens.issue(user)
        return TokenResponse(issued.accessToken, issued.refreshToken, expiresIn = issued.expiresIn, user = toResponse(user))
    }

    private fun toResponse(u: User) = UserResponse(u.id, u.email, u.displayName, u.createdAt)
}
