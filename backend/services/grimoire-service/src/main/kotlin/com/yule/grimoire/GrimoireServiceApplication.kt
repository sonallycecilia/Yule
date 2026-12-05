package com.yule.grimoire

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication(scanBasePackages = ["com.yule.grimoire", "com.yule.common"])
class GrimoireServiceApplication

fun main(args: Array<String>) {
    runApplication<GrimoireServiceApplication>(*args)
}
