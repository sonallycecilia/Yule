package com.yule.common.security

import org.springframework.security.oauth2.jwt.Jwt
import java.util.UUID

/** Id do usuário dono do token (claim `sub`). Use com `@AuthenticationPrincipal jwt: Jwt`. */
val Jwt.userId: UUID get() = UUID.fromString(subject)
