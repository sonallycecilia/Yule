package com.yule.common.web

import jakarta.servlet.http.HttpServletRequest
import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.http.ProblemDetail
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.MissingServletRequestParameterException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException
import org.springframework.web.multipart.MaxUploadSizeExceededException
import org.springframework.web.servlet.resource.NoResourceFoundException
import java.net.URI

/**
 * Todos os erros saem no formato Problem Details (RFC 9457), `Content-Type: application/problem+json`:
 *
 * ```json
 * { "type": "about:blank", "title": "Dados inválidos", "status": 400,
 *   "detail": "Corrija os campos indicados.", "instance": "/entries",
 *   "errors": [ { "field": "title", "message": "não deve estar em branco" } ] }
 * ```
 */
@RestControllerAdvice
class GlobalExceptionHandler {
    private val log = LoggerFactory.getLogger(javaClass)

    data class FieldError(val field: String, val message: String)

    @ExceptionHandler(NotFoundException::class)
    fun notFound(e: NotFoundException, req: HttpServletRequest) = problem(HttpStatus.NOT_FOUND, "Não encontrado", e.message, req)

    @ExceptionHandler(NoResourceFoundException::class)
    fun noRoute(e: NoResourceFoundException, req: HttpServletRequest) =
        problem(HttpStatus.NOT_FOUND, "Não encontrado", "Rota inexistente.", req)

    @ExceptionHandler(ConflictException::class)
    fun conflict(e: ConflictException, req: HttpServletRequest) = problem(HttpStatus.CONFLICT, "Conflito", e.message, req)

    @ExceptionHandler(BadRequestException::class)
    fun badRequest(e: BadRequestException, req: HttpServletRequest) =
        problem(HttpStatus.BAD_REQUEST, "Requisição inválida", e.message, req)

    @ExceptionHandler(UnauthorizedException::class)
    fun unauthorized(e: UnauthorizedException, req: HttpServletRequest) =
        problem(HttpStatus.UNAUTHORIZED, "Não autenticado", e.message, req)

    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun invalid(e: MethodArgumentNotValidException, req: HttpServletRequest) =
        problem(HttpStatus.BAD_REQUEST, "Dados inválidos", "Corrija os campos indicados.", req).apply {
            setProperty("errors", e.bindingResult.fieldErrors.map { FieldError(it.field, it.defaultMessage ?: "inválido") })
        }

    @ExceptionHandler(HttpMessageNotReadableException::class)
    fun unreadable(e: HttpMessageNotReadableException, req: HttpServletRequest) =
        problem(HttpStatus.BAD_REQUEST, "JSON inválido", "O corpo da requisição não pôde ser lido. Confira os tipos e valores dos campos.", req)

    @ExceptionHandler(MethodArgumentTypeMismatchException::class)
    fun typeMismatch(e: MethodArgumentTypeMismatchException, req: HttpServletRequest) =
        problem(HttpStatus.BAD_REQUEST, "Parâmetro inválido", "Valor inválido para '${e.name}': ${e.value}", req)

    @ExceptionHandler(MissingServletRequestParameterException::class)
    fun missingParam(e: MissingServletRequestParameterException, req: HttpServletRequest) =
        problem(HttpStatus.BAD_REQUEST, "Parâmetro obrigatório", "Informe o parâmetro '${e.parameterName}'.", req)

    @ExceptionHandler(MaxUploadSizeExceededException::class)
    fun tooLarge(e: MaxUploadSizeExceededException, req: HttpServletRequest) =
        problem(HttpStatus.CONTENT_TOO_LARGE, "Arquivo grande demais", "O limite é 5 MB por arquivo.", req)

    @ExceptionHandler(Exception::class)
    fun unexpected(e: Exception, req: HttpServletRequest): ProblemDetail {
        log.error("Erro inesperado em {} {}", req.method, req.requestURI, e)
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno", "Algo deu errado. Tente de novo em instantes.", req)
    }

    private fun problem(status: HttpStatus, title: String, detail: String?, req: HttpServletRequest) =
        ProblemDetail.forStatusAndDetail(status, detail ?: title).apply {
            this.title = title
            instance = URI.create(req.requestURI)
        }
}
