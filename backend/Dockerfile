# Stage 1: Build with Gradle inside Docker
FROM gradle:8-jdk21 AS build
WORKDIR /app

COPY build.gradle settings.gradle ./
RUN gradle dependencies --no-daemon || true

COPY src ./src
RUN gradle bootJar --no-daemon -x test

# Stage 2: Runtime with JRE 21 Alpine
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S qabank && adduser -S qabank -G qabank
COPY --from=build /app/build/libs/*.jar app.jar
RUN chown qabank:qabank app.jar

USER qabank
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
