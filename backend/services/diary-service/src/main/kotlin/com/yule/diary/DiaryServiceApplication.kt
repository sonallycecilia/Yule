package com.yule.diary

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication(scanBasePackages = ["com.yule.diary", "com.yule.common"])
class DiaryServiceApplication

fun main(args: Array<String>) {
    runApplication<DiaryServiceApplication>(*args)
}
