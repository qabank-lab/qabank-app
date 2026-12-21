# Arquitetura do Sistema — QA Bank Lab

Este documento descreve a topologia de containers, o fluxo de requisições, a estratégia de observabilidade e a evolução arquitetural prevista para o `qabank-app`.

---

## 1. Diagrama de Arquitetura (Etapa `SETUP`)

```text
                        [ Navegador / Testes Automatizados (QA) ]
                                           |
             +-----------------------------+-----------------------------+
             |                             |                             |
             v                             v                             v
    http://localhost:3000         http://localhost:8080         http://localhost:8088
  +------------------------+      (Swagger UI / API)          +--------------------+
  |   frontend (Nginx)     |                                  |  dozzle (:8080)    |
  |  SPA React + Vite + TS |                                  |  Logs JSON (ro)    |
  |  Proxy /api/* -------+ |                                  +--------------------+
  +------------------------+                                             ^
                         |                                               | docker.sock (ro)
                         | rede interna: qabank-network                  |
                         v                                    (stdout estruturado)
                +-------------------------------------+
                |      backend (Spring Boot 3 /       |
                |       Java 21 / Gradle) :8080       |
                +------------------+------------------+
                                   |
                 +-----------------+-----------------+
                 |                                   |
                 v                                   v
      +---------------------+             +-----------------------+
      |    mysql (8.0)      |             |   wiremock (3.9.1)    |
      |    porta :3306      |             |   interna :8080       |
      |  Flyway + Volume    |             |   host    :8081       |
      +---------------------+             +-----------------------+
```

### Mapa de Portas

| Porta Host | Serviço | Uso Principal |
|---|---|---|
| `:3000` | `frontend` | Interface React servida pelo Nginx e proxy `/api/*` → `backend:8080/api/*` |
| `:8080` | `backend` | API REST Spring Boot, `/actuator/health` e `/swagger-ui.html` |
| `:3306` | `mysql` | Banco de dados MySQL 8.0 (`utf8mb4`) |
| `:8081` | `wiremock` | Mock HTTP de serviços externos (`/__admin/mappings`, `/health`) |
| `:8088` | `dozzle` | Dashboard de logs em tempo real dos containers |

---

## 2. Fluxo de Requisições e Observabilidade (`X-Request-Id`)

1. **Entrada pelo Frontend/Nginx (`:3000`):**
   - O cliente acessa a aplicação em `http://localhost:3000`.
   - Chamadas para `/api/*` são encaminhadas pelo Nginx para `http://backend:8080/api/*`, preservando `Host`, `X-Real-IP`, `X-Forwarded-For` e `X-Request-Id`.
2. **Correlação no Backend (`CorrelationIdFilter`):**
   - Toda requisição HTTP passa pelo `CorrelationIdFilter` (`OncePerRequestFilter`).
   - Se o header `X-Request-Id` vier preenchido, ele é reutilizado; caso contrário, o backend gera um novo UUID.
   - O valor é inserido no MDC (`requestId`), retornado no header de resposta `X-Request-Id` e limpo no bloco `finally`.
3. **Logs Estruturados em JSON (`stdout`):**
   - Configurados via `logback-spring.xml` com `logstash-logback-encoder`.
   - Cada evento de log emitido contém `timestamp`, `level`, `logger`, `message`, `requestId` e `event` (quando informado), permitindo filtragem rápida via Dozzle (`:8088`) ou `docker compose logs`.
4. **Resiliência e Erros (RFC 7807):**
   - Erros não tratados ou de validação são convertidos pelo `GlobalExceptionHandler` para `ProblemDetail` (RFC 7807), enriquecidos com `errorCode` e `requestId`.
   - Integrações externas (como a chamada ao WireMock em `GET /api/v1/system/status`) possuem timeouts curtos e degradação graciosa sem quebrar a resposta com HTTP `500`.

---

## 3. Evolução Prevista — Mensageria na Sprint 3

Na **Sprint 3**, a arquitetura será estendida com uma camada de mensageria assíncrona baseada em **Apache Kafka** (porta `:9092`) conectada à rede `qabank-network`:

```text
  backend (:8080)  --[eventos de domínio]-->  kafka (:9092)  -->  consumers / processamento assíncrono
```

- A camada de mensageria reutilizará o mesmo padrão de correlação (`X-Request-Id` propagado nos headers das mensagens) e logs JSON estruturados.
- Esta camada não é provisionada na etapa `SETUP` para manter o *Walking Skeleton* leve e enxuto.
