# Card `QA-01` — Cadastro, Login, Logoff e Proteção de Sessão (JWT)

> **Sprint:** Sprint 1 (MVP)  
> **Branch:** `feat/sprint-1-mvp`  
> **Escopo:** Autenticação stateless (JWT `HS256`), cadastro com criação automática de conta digital, consulta de sessão autenticada, logoff com revogação de token e tela `/home` provisória. Funcionalidades de saldo/depósito entram no card `QA-02`.

---

## 1. Objetivo e Regras de Negócio

- **Cadastro (`users` + `accounts`):**
  - Sanitiza `cpf` mantendo apenas dígitos (`\D`) e valida algoritmo oficial (11 dígitos, dígitos verificadores e rejeição de sequências iguais como `00000000000`).
  - `fullName`: obrigatório, `trim` com 3 a 120 caracteres.
  - `email`: obrigatório, formato válido, normalizado em `lowercase` e `trim`.
  - `password`: obrigatório, mínimo 8 caracteres, ao menos 1 letra e 1 número (armazenado exclusivamente como hash **BCrypt**).
  - `termsAccepted`: obrigatório e deve ser `true` (registra `terms_accepted_at`).
  - Unicidade garantida para `cpf` e `email` (`409 Conflict`).
  - Em transação (`@Transactional`), cria automaticamente registro em `accounts` com `account_number` único no formato `0001-XXXXXX` e `balance = 0.00`.
  - Jamais retorna `passwordHash` na resposta ou em logs.
- **Login e Sessão (JWT `HS256`):**
  - Stateless (`SessionCreationPolicy.STATELESS`).
  - Emite token JWT contendo `jti` (UUID), `sub` (`userId`), `email`, `iat` e `exp`.
  - Credenciais inválidas retornam `401 Unauthorized` com mensagem genérica (`INVALID_CREDENTIALS`).
- **Logoff e Revogação:**
  - `POST /api/v1/auth/logout` persiste `jti`, `expires_at` e `revoked_at` em `revoked_tokens` e retorna `204 No Content`.
  - Requisições subsequentes com o mesmo token são bloqueadas no filtro JWT com `401` (`TOKEN_REVOKED`).
- **Proteção de Rotas:**
  - **Públicas:** `/api/v1/system/status`, `/api/v1/auth/register`, `/api/v1/auth/login`, `/actuator/health`, `/swagger-ui/**`, `/swagger-ui.html`, `/v3/api-docs/**`.
  - **Protegidas:** todas as demais rotas `/api/v1/**` exigem `Authorization: Bearer <token>` válido e não revogado.
  - **Frontend:** `/` redireciona para `/home` (com token) ou `/login` (sem token). `/home` valida a sessão via `GET /api/v1/auth/me`. `/status` permanece público e preservado.

---

## 2. Tabela de Endpoints

| Método | Rota | Autenticação | Status Codes e `errorCode`s |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Pública | `201 Created` (`{ id, fullName, email, accountNumber, createdAt }`) · `400 Bad Request` (`INVALID_CPF`, `VALIDATION_ERROR` com mapa `errors`, `MALFORMED_REQUEST`) · `409 Conflict` (`CPF_ALREADY_EXISTS`, `EMAIL_ALREADY_EXISTS`) |
| `POST` | `/api/v1/auth/login` | Pública | `200 OK` (`{ accessToken, tokenType, expiresIn, user }`) · `400 Bad Request` (`VALIDATION_ERROR`, `MALFORMED_REQUEST`) · `401 Unauthorized` (`INVALID_CREDENTIALS`) |
| `GET` | `/api/v1/auth/me` | `BearerAuth` | `200 OK` (`{ id, fullName, email, cpf, accountNumber }`) · `401 Unauthorized` (`UNAUTHORIZED`, `TOKEN_EXPIRED`, `TOKEN_REVOKED`) |
| `POST` | `/api/v1/auth/logout` | `BearerAuth` | `204 No Content` · `401 Unauthorized` (`UNAUTHORIZED`, `TOKEN_EXPIRED`, `TOKEN_REVOKED`) |

Todos os erros seguem **RFC 7807** (`application/problem+json`) enriquecidos com `errorCode`, `requestId` e `timestamp`.

---

## 3. Eventos de Log Estruturado (JSON)

| Evento (`event`) | Campos Obrigatórios | Quando é Emitido |
|---|---|---|
| `USER_REGISTERED` | `timestamp`, `level`, `logger`, `message`, `requestId`, `outcome` (`SUCCESS`/`FAILURE`), `userId` (no sucesso), `reason` (na falha) | Tentativas de cadastro (`INVALID_CPF`, `CPF_ALREADY_EXISTS`, `EMAIL_ALREADY_EXISTS` ou sucesso) |
| `AUTH_LOGIN` | `timestamp`, `level`, `logger`, `message`, `requestId`, `outcome` (`SUCCESS`/`FAILURE`), `userId` (quando encontrado), `reason` (na falha) | Tentativas de autenticação (`INVALID_CREDENTIALS` ou sucesso) |
| `AUTH_LOGOUT` | `timestamp`, `level`, `logger`, `message`, `requestId`, `outcome` (`SUCCESS`), `userId` | Encerramento de sessão e gravação do `jti` em `revoked_tokens` |

> **Segurança:** senha em texto puro, `passwordHash` e `accessToken` **nunca** são registrados em log.

---

## 4. Critérios de Aceite

1. Migration `V2__create_auth_and_account_tables.sql` aplicada pelo Flyway sem warnings e validada com `ddl-auto=validate`.
2. Cadastro com CPF inválido (`00000000000` ou dígito verificador incorreto) retorna `400 INVALID_CPF` e exibe erro inline + Toast.
3. Cadastro válido retorna `201 Created` com `accountNumber` no formato `0001-XXXXXX`, cria conta com saldo `0.00`, exibe Toast de sucesso e alterna para a aba **Entrar**.
4. Duplicidade de CPF ou e-mail retorna `409 Conflict` (`CPF_ALREADY_EXISTS` / `EMAIL_ALREADY_EXISTS`) e exibe erro no campo correspondente + Toast.
5. Login inválido retorna `401 INVALID_CREDENTIALS`, exibe alerta inline (`login-form-error`) e Toast.
6. Login válido retorna `200 OK` com JWT `HS256`, persiste a sessão no `localStorage` e redireciona para `/home`.
7. `GET /api/v1/auth/me` retorna os dados do usuário autenticado e exibe nome e número da conta na `/home`.
8. `POST /api/v1/auth/logout` revoga o token (`204 No Content`), limpa o `localStorage` e redireciona para `/login` com Toast de confirmação; reutilizar o mesmo token retorna `401 TOKEN_REVOKED`.
9. Testes unitários do backend (`CpfValidatorTest`, `AuthServiceTest`, `JwtServiceTest`) passam 100% durante o build containerizado.
10. Tela `/status` preservada intacta e acessível pelo link `"Status"` no rodapé de `/login` e no cabeçalho de `/home`.

---

## 5. Seletores `data-testid` para Automação E2E

### Navegação e Abas (`LoginPage.tsx`)
- `tab-login` — aba **Entrar**
- `tab-register` — aba **Criar Conta**
- `footer-switch-to-register` — botão **Criar conta** no rodapé do card
- `footer-switch-to-login` — botão **Entrar** no rodapé do card
- `login-status-link` — link **Status** (`Ambiente QA Lab • v1.0 • Status`)

### Formulário de Login (`LoginForm.tsx`)
- `login-form-error` — alerta de erro no topo do formulário (`role="alert"`)
- `login-email` — campo de e-mail
- `login-password` — campo de senha
- `login-toggle-password` — botão mostrar/ocultar senha
- `login-submit` — botão **Entrar**

### Formulário de Cadastro (`RegisterForm.tsx`)
- `register-name` — campo Nome completo
- `register-cpf` — campo CPF (com máscara em tempo real)
- `register-email` — campo E-mail
- `register-password` — campo Senha
- `register-toggle-password` — botão mostrar/ocultar senha
- `password-rule-length` (`data-valid="true" | "false"`) — regra mínimo 8 caracteres
- `password-rule-alphanumeric` (`data-valid="true" | "false"`) — regra 1 letra e 1 número
- `register-confirm-password` — campo Confirmar senha
- `register-toggle-confirm-password` — botão mostrar/ocultar confirmação
- `register-terms` — checkbox Termos de Uso
- `register-terms-link` — botão **Termos de Uso** (abre o modal)
- `register-submit` — botão **Criar conta**

### Modal de Termos (`TermsModal.tsx`) e Toast (`AuthToast.tsx`)
- `terms-modal` — diálogo (`role="dialog"`, `aria-modal="true"`)
- `terms-modal-close-icon` — botão X no cabeçalho
- `terms-modal-close` — botão **Fechar**
- `terms-modal-accept` — botão **Li e aceito**
- `auth-toast` — notificação flutuante (`role="status"` em sucesso, `role="alert"` em erro)
- `auth-toast-close` — botão fechar notificação

### Home Provisória (`HomePage.tsx`)
- `home-user-name` — nome do usuário autenticado
- `home-account-number` — número da conta (`0001-XXXXXX`)
- `home-status-link` — link para `/status`
- `logout-button` — botão **Sair**
