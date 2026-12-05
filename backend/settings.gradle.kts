rootProject.name = "yule-backend"

// Bibliotecas compartilhadas (não sobem sozinhas)
include("libs:lunar", "libs:common")

// Microsserviços (cada um vira um container)
include(
    "services:auth-service",
    "services:diary-service",
    "services:grimoire-service",
    "services:calendar-service",
)
