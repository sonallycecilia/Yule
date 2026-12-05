package com.yule.grimoire.file

import com.yule.common.security.userId
import com.yule.common.web.BadRequestException
import com.yule.common.web.NotFoundException
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.beans.factory.annotation.Value
import org.springframework.core.io.FileSystemResource
import org.springframework.http.CacheControl
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.nio.file.Files
import java.nio.file.Path
import java.time.Duration
import java.time.Instant
import java.util.UUID

data class FileResponse(
    val id: UUID,
    /** Caminho para usar no frontend (passa pelo gateway). */
    val url: String,
    val originalName: String,
    val contentType: String,
    val sizeBytes: Long,
    val createdAt: Instant,
)

@RestController
@RequestMapping("/files")
@Tag(name = "Arquivos")
class FileController(
    private val files: StoredFileRepository,
    @Value("\${yule.files.dir}") dir: String,
) {
    private val root: Path = Path.of(dir).toAbsolutePath().also { Files.createDirectories(it) }

    @PostMapping(consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Envia uma imagem (JPEG, PNG, WebP ou GIF, até 5 MB). Use o id devolvido em imageFileId da ficha")
    fun upload(@AuthenticationPrincipal jwt: Jwt, @RequestParam("file") file: MultipartFile): FileResponse {
        val type = file.contentType
        if (file.isEmpty) throw BadRequestException("O arquivo está vazio.")
        if (type !in ALLOWED) throw BadRequestException("Tipo não aceito: $type. Envie JPEG, PNG, WebP ou GIF.")

        val id = UUID.randomUUID()
        val relative = "${jwt.userId}/$id"
        val target = root.resolve(relative)
        Files.createDirectories(target.parent)
        file.transferTo(target)

        val stored = files.save(
            StoredFile(
                id = id,
                userId = jwt.userId,
                originalName = file.originalFilename?.take(255) ?: "imagem",
                contentType = type!!,
                sizeBytes = file.size,
                storagePath = relative,
            ),
        )
        return FileResponse(stored.id, "/api/files/${stored.id}", stored.originalName, stored.contentType, stored.sizeBytes, stored.createdAt)
    }

    @GetMapping("/{id}")
    @Operation(summary = "Baixa a imagem (só o dono pode ver)")
    fun download(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID): ResponseEntity<FileSystemResource> {
        val stored = files.findByIdAndUserId(id, jwt.userId) ?: throw NotFoundException("Arquivo não encontrado.")
        val path = root.resolve(stored.storagePath)
        if (!Files.exists(path)) throw NotFoundException("Arquivo não encontrado no disco.")
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(stored.contentType))
            .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
            .body(FileSystemResource(path))
    }

    private companion object {
        val ALLOWED = setOf("image/jpeg", "image/png", "image/webp", "image/gif")
    }
}
