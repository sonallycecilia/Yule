package com.yule.calendar

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication(scanBasePackages = ["com.yule.calendar", "com.yule.common"])
class CalendarServiceApplication

fun main(args: Array<String>) {
    runApplication<CalendarServiceApplication>(*args)
}
