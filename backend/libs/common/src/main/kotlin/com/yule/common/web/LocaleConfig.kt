package com.yule.common.web

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.LocaleResolver
import org.springframework.web.servlet.i18n.FixedLocaleResolver
import java.util.Locale

/** A API fala português: mensagens de validação (ex.: "não deve estar em branco") saem em pt-BR. */
@Configuration
class LocaleConfig {
    @Bean
    fun localeResolver(): LocaleResolver = FixedLocaleResolver(Locale.of("pt", "BR"))
}
