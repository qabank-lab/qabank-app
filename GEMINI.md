# GEMINI.md — Memória Viva do Projeto `qabank-app`

> **Fonte oficial de verdade técnica, arquitetural e de governança do repositório `qabank-app` (QA Bank Lab).**

---

## 1. Visão Geral e Escopo Atual

O **`qabank-app` (QA Bank Lab)** é um Mini Banco Digital projetado para portfólio e estudos práticos de **Engenharia de Qualidade (QA)**, automação de testes (UI, API, contrato, integração e observabilidade) e arquitetura de software moderna.

- **Etapa atual:** `SETUP` (*Walking Skeleton*).
- **Escopo desta entrega:** Infraestrutura 100% containerizada de ponta a ponta (Frontend + Nginx → Backend Spring Boot → MySQL 8 + WireMock + Dozzle), com observabilidade estruturada, correlação de requisições, tratamento de erros RFC 7807 e verificação de conectividade via endpoint de fumaça (`GET /api/v1/system/status`).
- **Evolução prevista:** O projeto evoluirá em sprints futuras para incorporar funcionalidades bancárias e camada de mensageria assíncrona. Nenhum endpoint ou tela de domínio bancário deve ser criado durante a etapa `SETUP`.

---

## 2. Stack Tecnológica Obrigatória

| Camada | Tecnologia / Versão | Observações |
|---|---|---|
| **Backend** | Java 21 + Spring Boot 3.3+ | Build exclusivamente com **Gradle (nunca Maven)** |
| **Banco de Dados** | MySQL 8.0 | Charset `utf8mb4` / `utf8mb4_unicode_ci` |
| **Migrations** | Flyway (`flyway-core` + `flyway-mysql`) | Fonte única de verdade do schema (`ddl-auto=validate`) |
| **Documentação API** | SpringDoc OpenAPI (Swagger UI) | Acessível em `/swagger-ui.html` |
| **Frontend** | React + Vite + TypeScript | Servido em produção via Nginx com proxy reverso |
| **Proxy / Web Server** | Nginx (`nginx:alpine`) | Proxy `/api/` → Backend e fallback SPA |
| **Mock de Serviços Externos** | WireMock `3.9.1` | Com `--global-response-templating` |
| **Visualização de Logs** | Dozzle (`amir20/dozzle:latest`) | Leitura em tempo real dos containers via Docker socket (`ro`) |
| **Orquestração e Build** | Docker Compose + Docker multi-stage builds | 100% containerizado — sem dependência de Java, Gradle ou Node no host |

---

## 3. Mapa de Portas e Arquitetura de Comunicação

Todos os serviços comunicam-se internamente através da rede dedicada `qabank-network`:

| Serviço | Porta no Host | Porta Interna | Papel na Arquitetura |
|---|---|---|---|
| **Frontend (Nginx)** | `:3000` | `:80` | Serve a SPA React e faz proxy reverso de `/api/*` para `http://backend:8080/api/*` |
| **Backend (Spring Boot)** | `:8080` | `:8080` | API REST, Actuator (`/actuator/health`) e Swagger UI (`/swagger-ui.html`) |
| **MySQL 8** | `:3306` | `:3306` | Persistência relacional com volume nomeado `mysql_data` |
| **WireMock** | `:8081` | `:8080` | Simulação de gateways/serviços externos consumidos pelo backend (`http://wiremock:8080`) |
| **Dozzle** | `:8088` | `:8080` | Interface web para inspeção dos logs estruturados dos containers |

---

## 4. Design System Inicial e Convenção de QA

### Paleta de Cores (`QA Bank Lab`)
- **Base escura (Background / Surface):** `#0F172A`
- **Destaque / Sucesso / Online:** `#10B981`
- **Acentuação / Links / Info:** `#0EA5E9`

### Responsividade
- Layout responsivo e acessível pensado para **Desktop** e **Mobile Web** desde o início.

### Convenção de Seletores para Automação de QA
1. **Acessibilidade e Semântica (ARIA):** Utilizar landmarks semânticos (`header`, `main`, `section`, `footer`, `nav`) e atributos ARIA (`role`, `aria-label`, `aria-live`, `aria-busy`) sempre que aplicável.
2. **Estabilidade para Automação (`data-testid`):** Todo elemento dinâmico, interativo ou usado como ponto de asserção (cards de status, badges, valores dinâmicos como `requestId`, botões de ação e links rápidos) **deve** possuir um atributo `data-testid` estável e descritivo em `kebab-case`.

---

## 5. Padrões Técnicos Obrigatórios

- **Logs estruturados em JSON no `stdout`:** Configurados via `logback-spring.xml` com `logstash-logback-encoder`, incluindo obrigatoriamente os campos `timestamp`, `level`, `logger`, `message`, `requestId` e `event`.
- **Propagação e Correlação (`X-Request-Id`):**
  - O `CorrelationIdFilter` (`OncePerRequestFilter`) lê o header `X-Request-Id` da requisição (ou gera um UUID quando ausente/em branco), registra `requestId` no MDC, devolve `X-Request-Id` no header da resposta e limpa o MDC no bloco `finally`.
  - O Nginx preserva e encaminha `X-Request-Id`, `Host`, `X-Real-IP` e `X-Forwarded-For` no proxy `/api/`.
- **Tratamento de Erros Padronizado (RFC 7807):**
  - Centralizado em `GlobalExceptionHandler` (`@RestControllerAdvice`), retornando `ProblemDetail` (RFC 7807) enriquecido com `errorCode` e `requestId`.
- **Resiliência em Integrações Externas:**
  - Chamadas HTTP a serviços externos (ex.: WireMock via `RestClient`) devem usar timeouts curtos e tratamento explícito de falhas, emitindo log estruturado com `event` específico.
- **Segurança e Configuração:**
  - **Proibição absoluta de credenciais hardcoded** em código-fonte ou arquivos versionados de produção. Toda configuração sensível deve vir de variáveis de ambiente (`.env` local fora do Git, documentado em `.env.example`, com defaults seguros apenas para desenvolvimento local no Docker Compose).

---

## 6. Regra de Governança (OBRIGATÓRIA)

1. **Consulta prévia obrigatória:** Sempre ler e consultar este arquivo (`GEMINI.md`) antes de iniciar qualquer nova tarefa, sprint, refatoração ou correção.
2. **Atualização contínua:** Manter o `GEMINI.md` atualizado ao final de cada entrega aprovada, refletindo novos serviços, endpoints, portas, decisões arquiteturais ou padrões consolidados.
3. **Trava de alteração (PARAR e PERGUNTAR):** **PARE e pergunte explicitamente ao usuário antes de alterar qualquer regra de negócio, tecnologia da stack, porta exposta, contrato de API ou padrão visual/design system já estabelecido neste documento.**
