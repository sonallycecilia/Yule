// Código comum a todos os microsserviços: segurança (JWT), erros padronizados, paginação e OpenAPI.
plugins {
    `java-library`
    kotlin("plugin.spring")
}

val springdocVersion: String by rootProject.extra

dependencies {
    api("org.springframework.boot:spring-boot-starter-webmvc")
    api("org.springframework.boot:spring-boot-starter-validation")
    api("org.springframework.boot:spring-boot-starter-security")
    api("org.springframework.security:spring-security-oauth2-resource-server")
    api("org.springframework.security:spring-security-oauth2-jose")
    api("org.springframework.boot:spring-boot-starter-actuator")
    api("org.springdoc:springdoc-openapi-starter-webmvc-ui:$springdocVersion")
    api("tools.jackson.module:jackson-module-kotlin")
    api("org.jetbrains.kotlin:kotlin-reflect")
    api("org.springframework.data:spring-data-commons")
}
