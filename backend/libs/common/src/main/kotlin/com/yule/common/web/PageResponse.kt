package com.yule.common.web

import org.springframework.data.domain.Page

/** Envelope de listas paginadas. `page` começa em 0. */
data class PageResponse<T : Any>(
    val items: List<T>,
    val page: Int,
    val size: Int,
    val totalItems: Long,
    val totalPages: Int,
) {
    companion object {
        fun <E : Any, T : Any> from(page: Page<E>, map: (E) -> T) =
            PageResponse(page.content.map(map), page.number, page.size, page.totalElements, page.totalPages)
    }
}
