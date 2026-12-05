package com.yule.auth.token

import com.yule.auth.user.User
import com.yule.common.security.SecurityConfig
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.oauth2.jose.jws.MacAlgorithm
import org.springframework.security.oauth2.jwt.JwsHeader
import org.springframework.security.oauth2.jwt.JwtClaimsSet
import org.springframework.security.oauth2.jwt.JwtEncoderParameters
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder
import org.springframework.stereotype.Service
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Duration
import java.time.Instant
import java.util.Base64
import javax.crypto.SecretKey

/** Emite o access token (JWT curto) e o refresh token (opaco, longo, guardado como hash). */
@Service
class TokenService(
    secretKey: SecretKey,
    @Value("\${yule.jwt.access-token-ttl}") private val accessTtl: Duration,
    @Value("\${yule.jwt.refresh-token-ttl}") private val refreshTtl: Duration,
    private val refreshTokens: RefreshTokenRepository,
) {
    private val encoder = NimbusJwtEncoder.withSecretKey(secretKey).build()
    private val random = SecureRandom()

    data class IssuedTokens(val accessToken: String, val refreshToken: String, val expiresIn: Long)

    fun issue(user: User): IssuedTokens {
        val now = Instant.now()
        val claims = JwtClaimsSet.builder()
            .issuer(SecurityConfig.JWT_ISSUER)
            .subject(user.id.toString())
            .claim("email", user.email)
            .claim("name", user.displayName)
            .issuedAt(now)
            .expiresAt(now.plus(accessTtl))
            .build()
        val header = JwsHeader.with(MacAlgorithm.HS256).build()
        val access = encoder.encode(JwtEncoderParameters.from(header, claims)).tokenValue

        val refresh = ByteArray(32).also(random::nextBytes).let { Base64.getUrlEncoder().withoutPadding().encodeToString(it) }
        refreshTokens.save(RefreshToken(userId = user.id, tokenHash = hash(refresh), expiresAt = now.plus(refreshTtl)))

        return IssuedTokens(access, refresh, accessTtl.seconds)
    }

    companion object {
        fun hash(token: String): String =
            MessageDigest.getInstance("SHA-256").digest(token.toByteArray()).joinToString("") { "%02x".format(it) }
    }
}
