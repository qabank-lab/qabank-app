# GEMINI.md — Memória Viva do Projeto `qabank-app`

> **Fonte oficial de verdade técnica, arquitetural e de governança do repositório `qabank-app` (QA Bank Lab).**

---

## 1. Visão Geral e Escopo Atual

O **`qabank-app` (QA Bank Lab)** é um Mini Banco Digital projetado para portfólio e estudos práticos de **Engenharia de Qualidade (QA)**, automação de testes (UI, API, contrato, integração e observabilidade) e arquitetura de software moderna.

- **Etapa atual:** `Sprint 1 (MVP)` — Card **`QA-02`** (*Home/Saldo, Responsividade e Depósito*).
- **Escopo entregue até aqui:**
  - **SETUP (`Walking Skeleton`):** Infraestrutura 100% containerizada (Frontend + Nginx → Backend Spring Boot → MySQL 8 + WireMock + Dozzle), observabilidade estruturada, correlação `X-Request-Id`, erros RFC 7807 e `GET /api/v1/system/status`.
  - **`QA-01` (Sprint 1):** Cadastro com validação real de CPF e abertura automática de conta (`0001-XXXXXX`, saldo inicial `0.00`), login stateless com JWT (`HS256`), consulta de sessão (`GET /api/v1/auth/me`), logoff com revogação de token em banco (`revoked_tokens`), testes unitários JUnit 5 + Mockito, tela `/login` (abas Entrar/Criar Conta + Modal de Termos + Toast) e casca provisória protegida `/home`.
  - **`QA-02` (Sprint 1):** Tabela `transactions` (`V3`), endpoints autenticados de conta/depósito com lock pessimista (`GET /api/v1/accounts/me`, `GET /api/v1/accounts/me/transactions`, `POST /api/v1/accounts/me/deposits`), logs JSON `DEPOSIT_COMPLETED` / `DEPOSIT_FAILED`, testes unitários de depósito/conta e Dashboard `/home` responsivo (`Sidebar` Desktop vs `MobileHeader`/`MobileBottomNav` Mobile via `useIsDesktop()`), `BalanceCard`, `RecentTransactions`, `DepositModal` e `Toast`.
- **Próxima evolução prevista:** Transferências (`QA-03`), pagamentos de boleto com WireMock e tela completa de extrato (`QA-04`), seguidos de mensageria assíncrona.

---

## 2. Stack Tecnológica Obrigatória

| Camada | Tecnologia / Versão | Observações |
|---|---|---|
| **Backend** | Java 21 + Spring Boot `3.3.5` | Build exclusivamente com **Gradle (nunca Maven)** |
| **Segurança / Auth** | Spring Security + JJWT `0.12.6` (`HS256`) | Stateless, `BCryptPasswordEncoder`, revogação via tabela `revoked_tokens` |
| **Banco de Dados** | MySQL `8.0` | Charset `utf8mb4` / `utf8mb4_unicode_ci` |
| **Migrations** | Flyway (`flyway-core` + `flyway-mysql`) | Fonte única de verdade do schema (`ddl-auto=validate`) |
| **Documentação API** | SpringDoc OpenAPI `2.6.0` (Swagger UI) | `/swagger-ui.html` com esquema `BearerAuth` (JWT) |
| **Frontend** | React 18 + Vite + TypeScript + React Router 6 | Servido em produção via Nginx com proxy reverso |
| **Estilização / Ícones** | Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react` | Fontes `Plus Jakarta Sans` e `JetBrains Mono` |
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

## 4. Modelo de Dados (Migrations Flyway)

- **`V1__init_setup.sql`:**
  - `system_metadata`: registro de fumaça usado por `GET /api/v1/system/status`.
- **`V2__create_auth_and_account_tables.sql` (`utf8mb4_unicode_ci`, IDs `CHAR(36)` UUID):**
  - `users`: `id` PK, `full_name`, `cpf` `CHAR(11)` UNIQUE, `email` UNIQUE, `password_hash`, `terms_accepted_at`, `created_at`.
  - `accounts`: `id` PK, `user_id` UNIQUE (FK → `users.id`), `account_number` UNIQUE (`0001-XXXXXX`), `balance` `DECIMAL(15,2)` DEFAULT `0.00`, `created_at`.
  - `revoked_tokens`: `jti` `CHAR(36)` PK, `expires_at`, `revoked_at`.
- **`V3__create_transactions_table.sql` (`utf8mb4_unicode_ci`, IDs `CHAR(36)` UUID):**
  - `transactions`: `id` PK, `account_id` `CHAR(36)` NOT NULL (FK → `accounts.id`), `type` `VARCHAR(20)` NOT NULL (`'DEPOSIT'` no `QA-02`), `amount` `DECIMAL(15,2)` NOT NULL, `balance_after` `DECIMAL(15,2)` NOT NULL, `description` `VARCHAR(100)` NULL, `created_at` `TIMESTAMP` DEFAULT `CURRENT_TIMESTAMP`.
  - Índice: `idx_transactions_account_created (account_id, created_at DESC)`.

---

## 5. Rotas de API e Frontend

### Rotas da API Backend (`/api/v1`)
| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `GET` | `/api/v1/system/status` | Pública | Verificação de conectividade (Backend, MySQL, WireMock) |
| `POST` | `/api/v1/auth/register` | Pública | Cadastro (`201`) com validação real de CPF e criação automática de conta (`0001-XXXXXX`, `0.00`) |
| `POST` | `/api/v1/auth/login` | Pública | Autenticação (`200`) retornando `accessToken` JWT `HS256` e dados resumidos |
| `GET` | `/api/v1/auth/me` | `BearerAuth` | Dados do usuário autenticado e número da conta (`200`) |
| `POST` | `/api/v1/auth/logout` | `BearerAuth` | Revoga o `jti` em `revoked_tokens` (`204 No Content`) |
| `GET` | `/api/v1/accounts/me` | `BearerAuth` | Dados e saldo atualizado da conta do usuário autenticado (`200`) |
| `GET` | `/api/v1/accounts/me/transactions?limit=10` | `BearerAuth` | Últimas movimentações (`limit` `1..50`, padrão `10`) ordenadas por `createdAt DESC` (`200`) |
| `POST` | `/api/v1/accounts/me/deposits` | `BearerAuth` | Depósito atômico com lock pessimista (`0.01..50000.00`, máx. 2 casas decimais, descrição opcional até 100 chars) (`201`) |

### Regras de Autenticação e JWT
- **Sessão stateless:** `SessionCreationPolicy.STATELESS`, CSRF/Basic/FormLogin desabilitados.
- **Claims obrigatórias:** `jti` (UUID), `sub` (`userId`), `email`, `iat` e `exp`.
- **Variáveis de ambiente:** `JWT_SECRET` (>= 32 bytes para `HS256`) e `JWT_EXPIRATION_SECONDS` (default `3600`), definidas em `.env.example`, `docker-compose.yml` e `application.yml`.
- **Rotas públicas:** `/api/v1/system/status`, `/api/v1/auth/register`, `/api/v1/auth/login`, `/actuator/health`, `/swagger-ui.html`, `/swagger-ui/**`, `/v3/api-docs/**`. Todas as demais `/api/v1/**` exigem JWT válido e não revogado.
- **Erros RFC 7807:** `401 UNAUTHORIZED`, `401 TOKEN_EXPIRED`, `401 TOKEN_REVOKED`, `401 INVALID_CREDENTIALS`, `400 INVALID_CPF`, `400 VALIDATION_ERROR` (com mapa `errors: { campo -> mensagem }`), `400 DEPOSIT_LIMIT_EXCEEDED`, `400 INVALID_LIMIT`, `400 INVALID_ARGUMENT`, `409 CPF_ALREADY_EXISTS`, `409 EMAIL_ALREADY_EXISTS`.

### Rotas do Frontend (React Router)
| Rota | Acesso | Descrição |
|---|---|---|
| `/` | Redirecionamento | Direciona para `/home` se autenticado (`localStorage`) ou `/login` se deslogado |
| `/login` | Pública | Tela de acesso com abas **Entrar** / **Criar Conta**, Modal de Termos, Toast e link para `/status` |
| `/home` | Protegida | Dashboard responsivo (`Sidebar` Desktop / `MobileHeader` + `MobileBottomNav` Mobile via `useIsDesktop()`), saudação, cópia de conta (`0001-XXXXXX`), `BalanceCard` (toggle privacidade), ações rápidas, `RecentTransactions`, `DepositModal` e `Toast` |
| `/status` | Pública | Painel de verificação ponta a ponta da etapa `SETUP` (preservado com estilos isolados) |

---

## 6. Design System e Convenção de QA

### Design System (`QA Bank Lab`)
- **Framework e Ícones:** Tailwind CSS v4 (`@import "tailwindcss"` + `@theme` em `frontend/src/index.css`) + `lucide-react`.
- **Tipografia:** `Plus Jakarta Sans` (`--font-sans`) e `JetBrains Mono` (`--font-mono`, para CPF/números de conta/identificadores).
- **Paleta de Cores:**
  - Navy 950 / Base escura: `#0F172A`
  - Navy 900 / Surface escura: `#1E293B`
  - Destaque / Sucesso / Primário (`emerald`): `#10B981`
  - Acentuação / Links / Info (`sky`): `#0EA5E9`
  - Canvas claro (Área de formulários): `#F8FAFC`
  - Card / Superfície clara: `#FFFFFF`
  - Borda clara: `#E2E8F0`
  - Erro: `#EF4444`

### Responsividade e Convenção de Seletores (QA)
1. **Responsivo:** Layout Desktop (split-screen em `/login`, `Sidebar` fixa em `/home`) e Mobile Web com `MobileHeader` + `MobileBottomNav`.
2. **Unicidade no DOM:** O hook `useIsDesktop()` (`(min-width: 1024px)`) monta exclusivamente `<Sidebar />` em Desktop ou `<MobileHeader />` + `<MobileBottomNav />` em Mobile, garantindo compatibilidade com *strict mode* do Playwright para `nav-*` e `home-logout-btn`.
3. **Acessibilidade e Semântica (ARIA):** Landmarks (`header`, `main`, `section`, `aside`, `footer`, `nav`), pares `htmlFor`↔`id`, `role="tablist"`/`tab`/`tabpanel`/`dialog`/`alert`/`status`, `aria-invalid`, `aria-describedby`, `aria-live`, `aria-busy`, `aria-pressed`, `aria-current="page"`.
4. **Estabilidade para Automação (`data-testid`):** Todo elemento dinâmico, interativo ou ponto de asserção possui `data-testid` estável em `kebab-case` (além de `data-valid` nos critérios de senha).
   - Componentes da `/home` (`QA-02`): `Sidebar.tsx`, `MobileNav.tsx`, `BalanceCard.tsx`, `RecentTransactions.tsx`, `DepositModal.tsx`, `Toast.tsx`, `utils/currency.ts`, `hooks/useIsDesktop.ts`, `types/banking.ts`.
   - Principais seletores `/home`: `nav-home`, `nav-transfer`, `nav-bills`, `nav-statement`, `nav-status`, `home-logout-btn`, `home-greeting`, `home-account-number`, `home-copy-account`, `balance-card`, `balance-toggle-visibility`, `balance-value`, `balance-deposit-btn`, `action-deposit-btn`, `action-transfer-btn`, `action-bill-btn`, `recent-transactions-empty`, `recent-transactions-list`, `transaction-item`, `deposit-modal`, `deposit-amount-input`, `deposit-error-message`, `deposit-quick-50`, `deposit-quick-100`, `deposit-quick-500`, `deposit-quick-1000`, `deposit-description-input`, `deposit-cancel-btn`, `deposit-submit-btn`, `toast-notification`.

---

## 7. Padrões Técnicos Obrigatórios

- **Logs estruturados em JSON no `stdout`:** Configurados via `logback-spring.xml` com `logstash-logback-encoder`, incluindo `timestamp`, `level`, `logger`, `message`, `requestId` e `event`.
  - Eventos de domínio/infra consolidados: `SYSTEM_STATUS_CHECKED`, `EXTERNAL_GATEWAY_CHECK_FAILED`, `DATABASE_CHECK_FAILED`, `USER_REGISTERED`, `AUTH_LOGIN`, `AUTH_LOGOUT`, `DEPOSIT_COMPLETED`, `DEPOSIT_FAILED`.
  - **Nunca** logar senha em texto puro, `passwordHash` ou `accessToken`.
- **Propagação e Correlação (`X-Request-Id`):**
  - `CorrelationIdFilter` (`OncePerRequestFilter`) lê ou gera UUID para `X-Request-Id`, registra `requestId` no MDC, devolve o header na resposta e limpa o MDC no `finally`.
  - Nginx preserva e encaminha `X-Request-Id`, `Host`, `X-Real-IP` e `X-Forwarded-For` no proxy `/api/`.
- **Tratamento de Erros Padronizado (RFC 7807):**
  - Centralizado em `GlobalExceptionHandler` (`@RestControllerAdvice`) e `ProblemDetailResponseWriter` (camada Security), retornando `ProblemDetail` (`application/problem+json`) enriquecido com `errorCode`, `requestId` e `timestamp`.
- **Resiliência em Integrações Externas:**
  - Chamadas HTTP externas (ex.: WireMock via `RestClient`) com timeouts curtos e tratamento explícito de falhas.
- **Segurança e Configuração:**
  - **Proibição absoluta de credenciais hardcoded** em código-fonte ou arquivos versionados de produção. Toda configuração sensível deve vir de variáveis de ambiente (`.env` fora do Git, documentado em `.env.example`, com defaults apenas para desenvolvimento local no Docker Compose).

---

## 8. Regra de Governança (OBRIGATÓRIA)

1. **Consulta prévia obrigatória:** Sempre ler e consultar este arquivo (`GEMINI.md`) antes de iniciar qualquer nova tarefa, sprint, refatoração ou correção.
2. **Atualização contínua:** Manter o `GEMINI.md` atualizado ao final de cada entrega aprovada, refletindo novos serviços, endpoints, portas, decisões arquiteturais ou padrões consolidados.
3. **Trava de alteração (PARAR e PERGUNTAR):** **PARE e pergunte explicitamente ao usuário antes de alterar qualquer regra de negócio, tecnologia da stack, porta exposta, contrato de API ou padrão visual/design system já estabelecido neste documento.**
