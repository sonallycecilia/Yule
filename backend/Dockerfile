# syntax=docker/dockerfile:1
# Imagem de QUALQUER microsserviço do backend. Qual serviço é decidido pelo argumento SERVICE:
#   docker build --build-arg SERVICE=diary-service -t yule/diary-service .
# O estágio "build" é idêntico para todos os serviços, então o Docker compila uma vez só e reaproveita.

FROM gradle:9.9.3-jdk21 AS build
WORKDIR /workspace
COPY settings.gradle.kts build.gradle.kts gradle.properties ./
COPY libs libs
COPY services services
RUN --mount=type=cache,target=/home/gradle/.gradle \
    gradle --no-daemon bootJar -x test

FROM eclipse-temurin:21-jre-alpine
ARG SERVICE
RUN test -n "$SERVICE" || (echo "Informe --build-arg SERVICE=<nome-do-serviço>" && false)
RUN addgroup -S yule && adduser -S yule -G yule && mkdir -p /data/files && chown yule:yule /data/files
WORKDIR /app
COPY --from=build /workspace/services/${SERVICE}/build/libs/app.jar app.jar
USER yule
ENV PORT=8080 \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s --retries=5 \
    CMD wget -qO- http://localhost:8080/actuator/health | grep -q '"UP"' || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
