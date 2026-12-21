# QA Bank Lab (`qabank-app`)

Mini Banco Digital containerizado desenvolvido para portfólio e estudos práticos de **Engenharia de Qualidade (QA)**, automação de testes, observabilidade e arquitetura de software.

> **Status atual:** Etapa `SETUP` (*Walking Skeleton*) — infraestrutura completa ponta a ponta validada com Docker Compose, sem regras ou telas de negócio ainda.

---

## Mapa de Serviços e Portas

| Serviço | URL / Endpoint Local | Porta | Descrição |
|---|---|---|---|
| **Frontend (React + Nginx)** | http://localhost:3000 | `3000` | Interface web SPA + proxy reverso `/api/*` |
| **Backend (Spring Boot 3)** | http://localhost:8080 | `8080` | API REST Java 21 + Actuator (`/actuator/health`) |
| **Swagger UI (OpenAPI)** | http://localhost:8080/swagger-ui.html | `8080` | Documentação interativa da API |
| **MySQL 8** | `localhost:3306` | `3306` | Banco de dados relacional com migrations Flyway |
| **WireMock** | http://localhost:8081/__admin/mappings | `8081` | Mock de serviços/gateways externos |
| **Dozzle** | http://localhost:8088 | `8088` | Visualizador em tempo real dos logs JSON dos containers |

---

## Comandos Principais (Docker)

O projeto é **100% containerizado** (build multi-stage de Gradle e Node dentro do Docker). Não é necessário ter Java, Gradle ou Node instalados na máquina host.

### Subir a aplicação

```bash
# Subir rapidamente no dia a dia (sem rebuild, quando não houve alteração de código)
docker compose up -d

# Subir reconstruindo as imagens (primeira vez ou após alterar código/dependências)
docker compose up -d --build

# Subir em primeiro plano acompanhando os logs no terminal
docker compose up --build

# Verificar o status e healthcheck de cada serviço
docker compose ps
```

### Derrubar a aplicação (para não pesar o notebook)

```bash
# 1) Parar os containers sem removê-los (libera CPU/RAM e volta rápido com `docker compose start`)
docker compose stop

# 2) Derrubar e remover os containers mantendo os dados do MySQL (recomendado ao encerrar o uso)
docker compose down

# 3) Reset completo: derrubar containers e apagar volumes/dados do banco
docker compose down -v
```

> **Dica para liberar toda a RAM no Windows (Docker Desktop + WSL 2):**
> Após rodar `docker compose down`, o processo `Vmmem` (WSL 2) ainda pode manter parte da RAM reservada. Se quiser o notebook 100% livre para outras atividades:
> 1. Feche o **Docker Desktop** (clique com o botão direito no ícone da bandeja do Windows → **Quit Docker Desktop**).
> 2. *(Opcional)* No PowerShell, execute `wsl --shutdown` para liberar imediatamente a memória do WSL 2.
> Quando quiser voltar a usar o projeto, basta abrir o Docker Desktop novamente e rodar `docker compose up -d`.

---

## Documentação

- [Guia de Setup e Troubleshooting](docs/setup.md)
- [Arquitetura, Observabilidade e Roadmap Técnico](docs/architecture.md)
- [Memória Viva e Governança do Projeto](GEMINI.md)