package com.yule.common.web

/** 404 — o recurso não existe ou não pertence ao usuário. */
class NotFoundException(message: String) : RuntimeException(message)

/** 409 — conflito com o estado atual (ex.: e-mail já cadastrado). */
class ConflictException(message: String) : RuntimeException(message)

/** 400 — regra de negócio violada que a validação de campos não pega. */
class BadRequestException(message: String) : RuntimeException(message)

/** 401 — credenciais inválidas (login, refresh token). */
class UnauthorizedException(message: String) : RuntimeException(message)
