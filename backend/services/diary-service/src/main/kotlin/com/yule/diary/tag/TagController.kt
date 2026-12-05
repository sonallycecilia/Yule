package com.yule.diary.tag

import com.yule.common.security.userId
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag as ApiTag
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

data class TagResponse(val name: String, val count: Long)

@RestController
@ApiTag(name = "Tags")
class TagController(private val tags: TagRepository) {

    @GetMapping("/tags")
    @Operation(summary = "Tags do usuário com o número de entradas em cada uma")
    fun list(@AuthenticationPrincipal jwt: Jwt) = tags.countByUser(jwt.userId).map { TagResponse(it.getName(), it.getCount()) }
}
