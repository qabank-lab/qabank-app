# Card `QA-02` — Home (Saldo), Responsividade e Depósito

> **Sprint:** Sprint 1 (MVP)  
> **Branch:** `feat/qa-02-home-deposito`  
> **Escopo:** Consulta de dados/saldo da conta autenticada, listagem das últimas movimentações, operação atômica de depósito com lock pessimista em banco, observabilidade em JSON e interface `/home` responsiva (Desktop e Mobile). Transferências (`QA-03`), pagamento de boletos/WireMock (`QA-04`) e tela completa de extrato (`QA-04`) estão fora deste card.

---

## 1. Objetivo e Regras de Negócio

- **Isolamento estrito por sessão JWT:** todos os endpoints `/api/v1/accounts/**` exigem `BearerAuth` válido e não revogado e derivam o usuário exclusivamente de `AuthenticatedUser` (jamais aceitam `userId` ou `accountId` arbitrário no payload).
- **Saldo e Movimentações (`transactions`):**
  - Tabela `transactions` (`V3__create_transactions_table.sql`, `utf8mb4_unicode_ci`) com `type = 'DEPOSIT'` (preparada para futuros tipos da Sprint 1) e índice `idx_transactions_account_created (account_id, created_at DESC)`.
  - `GET /api/v1/accounts/me` retorna o saldo (`BigDecimal` com 2 casas decimais) e metadados da conta autenticada.
  - `GET /api/v1/accounts/me/transactions?limit=10` retorna movimentações ordenadas por `createdAt DESC`, com `limit` opcional padrão `10` e validado entre `1` e `50` (`400 INVALID_LIMIT` fora do intervalo; `400 INVALID_ARGUMENT` se não numérico).
- **Depósito atômico:**
  - `amount`: obrigatório, mínimo `0.01`, máximo de 2 casas decimais (`@Digits(integer = 13, fraction = 2)`).
  - Limite máximo por operação: `50000.00`. Valores `> 50000.00` são rejeitados com `400 Bad Request`, `errorCode = "DEPOSIT_LIMIT_EXCEEDED"` e `detail = "O limite máximo por depósito é de R$ 50.000,00."`.
  - `description`: opcional; aplica `trim()`; se vazia após `trim()`, é persistida como `null`; máximo de `100` caracteres.
  - Persistência `@Transactional` buscando `Account` via `LockModeType.PESSIMISTIC_WRITE` (`findByUserIdForUpdate`) antes de creditar o saldo e inserir a transação com `balanceAfter`.
- **Experiência `/home` (Desktop e Mobile):**
  - Carrega conta e últimas 10 movimentações em paralelo via API real (sem mocks ou delays artificiais). Em `401`, limpa sessão e redireciona para `/login`.
  - Formata agência e conta sem duplicar `0001` (`Agência 0001 • Conta 376560` na Home e `Ag 0001 · 376560` no `MobileHeader`), copiando o identificador completo `0001-376560` ao clicar em **Copiar**.
  - `action-bill-btn` permite quebra de linha limpa em `375px` para evitar truncamento (`Pagar Bole...`).
  - `useIsDesktop()` (`(min-width: 1024px)`) garante unicidade de `data-testid` no DOM (compatível com *strict mode* do Playwright).
  - Botão **Status do Sistema** (`nav-status`) navega para `/status` e **Sair** (`home-logout-btn`) executa `POST /api/v1/auth/logout`, limpa sessão e redireciona para `/login`.

---

## 2. Contrato de Endpoints

| Método | Rota | Autenticação | Status Codes e `errorCode`s |
|---|---|---|---|
| `GET` | `/api/v1/accounts/me` | `BearerAuth` | `200 OK` (`{ id, accountNumber, fullName, balance, createdAt }`) · `401 Unauthorized` (`UNAUTHORIZED`, `TOKEN_EXPIRED`, `TOKEN_REVOKED`) |
| `GET` | `/api/v1/accounts/me/transactions?limit=10` | `BearerAuth` | `200 OK` (`{ items: [{ id, type, amount, balanceAfter, description, createdAt }], total }`) · `400 Bad Request` (`INVALID_LIMIT`, `INVALID_ARGUMENT`) · `401 Unauthorized` |
| `POST` | `/api/v1/accounts/me/deposits` | `BearerAuth` | `201 Created` (`{ transaction: { id, type, amount, balanceAfter, description, createdAt }, balance }`) · `400 Bad Request` (`VALIDATION_ERROR` com `errors`, `DEPOSIT_LIMIT_EXCEEDED`, `MALFORMED_REQUEST`) · `401 Unauthorized` |

Todos os erros seguem **RFC 7807** (`application/problem+json`) enriquecidos com `errorCode`, `requestId` e `timestamp`.

### Exemplo de Request/Response — `POST /api/v1/accounts/me/deposits`

```json
{
  "amount": 150.00,
  "description": "Depósito inicial"
}
```

```json
{
  "transaction": {
    "id": "b6d9f0a4-7b2c-4f25-8d5c-21f4cb1f9c12",
    "type": "DEPOSIT",
    "amount": 150.00,
    "balanceAfter": 150.00,
    "description": "Depósito inicial",
    "createdAt": "2026-12-23T05:00:00Z"
  },
  "balance": 150.00
}
```

### Exemplo de Erro — `DEPOSIT_LIMIT_EXCEEDED`

```json
{
  "type": "https://qabank.local/errors/deposit-limit-exceeded",
  "title": "Deposit Limit Exceeded",
  "status": 400,
  "detail": "O limite máximo por depósito é de R$ 50.000,00.",
  "instance": "/api/v1/accounts/me/deposits",
  "errorCode": "DEPOSIT_LIMIT_EXCEEDED",
  "requestId": "uuid",
  "timestamp": "2026-12-23T05:00:00Z"
}
```

---

## 3. Eventos de Log Estruturado (JSON)

| Evento (`event`) | Nível | Campos Obrigatórios | Quando é Emitido |
|---|---|---|---|
| `DEPOSIT_COMPLETED` | `INFO` | `timestamp`, `level`, `logger`, `message`, `requestId`, `outcome` (`SUCCESS`), `userId`, `accountId`, `transactionId`, `amount` | Após persistência atômica do depósito e atualização do saldo |
| `DEPOSIT_FAILED` | `WARN` | `timestamp`, `level`, `logger`, `message`, `requestId`, `outcome` (`FAILURE`), `userId` (quando autenticado), `reason` (`VALIDATION_ERROR`, `INVALID_AMOUNT`, `INVALID_AMOUNT_SCALE`, `DEPOSIT_LIMIT_EXCEEDED`, `DESCRIPTION_TOO_LONG`, `ACCOUNT_NOT_FOUND`) | Quando o depósito falha na validação Bean Validation ou nas regras de negócio |

---

## 4. Critérios de Aceite

1. Migration `V3__create_transactions_table.sql` aplicada pelo Flyway sem warnings e validada com `ddl-auto=validate`.
2. Requisições sem token para `/api/v1/accounts/**` retornam `401 Unauthorized` (RFC 7807).
3. `GET /api/v1/accounts/me` retorna saldo inicial `0.00` e dados exclusivos da conta autenticada.
4. `POST /api/v1/accounts/me/deposits` rejeita `<= 0`, mais de 2 casas decimais e `> 50000.00` (`400 DEPOSIT_LIMIT_EXCEEDED`).
5. Depósito válido retorna `201 Created` com `balance` e `balanceAfter` consistentes e atualiza `/home` com dados reais.
6. `GET /api/v1/accounts/me/transactions?limit=10` retorna movimentações ordenadas por `createdAt DESC`; `limit` fora de `1..50` retorna `400 INVALID_LIMIT`.
7. Logs JSON no `stdout` do container `backend` registram `DEPOSIT_COMPLETED` e `DEPOSIT_FAILED` com `requestId`.
8. Todos os testes unitários (`29` do `QA-01` + novos testes do `QA-02`) passam 100% em `gradle test`.
9. Layout responsivo em Desktop (`>= 1024px`) e Mobile (`375px`), sem truncamento de `Pagar Boleto` e sem `data-testid` duplicado no DOM.
10. Tela `/status` preservada e acessível via `nav-status`.

---

## 5. Mapa de Seletores `data-testid`

### Navegação (`Sidebar.tsx` Desktop / `MobileNav.tsx` Mobile — exclusivos via `useIsDesktop()`)
- `nav-home` — item **Início** (`aria-current="page"`)
- `nav-transfer` — item **Transferir** (em breve / `QA-03`)
- `nav-bills` — item **Pagar Boleto** / **Boletos** (`aria-label="Pagar Boleto"` no mobile, em breve / `QA-04`)
- `nav-statement` — item **Extrato** (em breve / `QA-04`)
- `nav-status` — **Status do Sistema** (navega para `/status`)
- `home-logout-btn` — **Sair** (chama `POST /api/v1/auth/logout`, limpa sessão e vai para `/login`)

### Home, Saldo e Movimentações (`HomePage.tsx`, `BalanceCard.tsx`, `RecentTransactions.tsx`)
- `home-greeting` — saudação `Olá, {nome}` (`<h1>`)
- `home-account-number` — `Agência {agencia} • Conta {numero}`
- `home-copy-account` — botão copiar número completo (`0001-XXXXXX`)
- `balance-card` — seção do card de saldo (`<section aria-label="Saldo da conta">`)
- `balance-toggle-visibility` — botão ocultar/exibir saldo (`aria-pressed`)
- `balance-value` — valor formatado (`R$ 0,00` ou `R$ ••••••`)
- `balance-deposit-btn` — botão CTA **Depositar** no hero card
- `action-deposit-btn` — ação rápida **Depositar**
- `action-transfer-btn` — ação rápida **Transferir**
- `action-bill-btn` — ação rápida **Pagar Boleto**
- `recent-transactions-empty` — estado vazio quando não há movimentações
- `recent-transactions-list` — lista `<ul>` de movimentações
- `transaction-item` — item `<li>` de cada movimentação

### Modal de Depósito (`DepositModal.tsx`) e Toast (`Toast.tsx`)
- `deposit-modal` — diálogo (`role="dialog"`, `aria-modal="true"`)
- `deposit-amount-input` — campo valor em reais (`id="deposit-amount-input"`)
- `deposit-error-message` — erro inline (`role="alert"`, `id="deposit-error-message"`)
- `deposit-quick-50` — atalho `+ R$ 50`
- `deposit-quick-100` — atalho `+ R$ 100`
- `deposit-quick-500` — atalho `+ R$ 500`
- `deposit-quick-1000` — atalho `+ R$ 1.000`
- `deposit-description-input` — campo descrição opcional (`maxLength=100`)
- `deposit-cancel-btn` — botão **Cancelar**
- `deposit-submit-btn` — botão **Confirmar depósito** (`type="submit"`)
- `toast-notification` — notificação (`role="alert"` para erro, `role="status"` para sucesso/info)
