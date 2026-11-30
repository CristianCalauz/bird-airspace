FROM node:24-alpine AS frontend
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
COPY bench/results/paired-replay-2026-11-30.json /build/bench/results/
RUN npm run build

FROM maven:3.10.2-eclipse-temurin-25-noble AS backend
WORKDIR /build
COPY backend/ backend/
COPY data/storks-*.csv data/
COPY data/ospreys-*.csv data/
COPY data/cranes-*.csv data/
COPY data/wind-*.csv data/
COPY --from=frontend /build/frontend/dist frontend/dist
RUN mvn -B -f backend/pom.xml package

FROM eclipse-temurin:25-jre-noble
WORKDIR /app
COPY --from=backend /build/backend/target/bird-airspace-*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
