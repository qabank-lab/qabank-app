# Guia de Setup Local — QA Bank Lab

Este guia mostra como subir o ambiente completo do `qabank-app` usando apenas **Docker** e **Docker Compose** (sem precisar instalar Java, Gradle ou Node na sua máquina).

---

## 1. Pré-requisitos

- **Git** instalado.
- **Docker Desktop** (no Windows, com backend **WSL 2** habilitado e em execução).
- Portas livres na máquina host: `3000`, `8080`, `3306`, `8081` e `8088`.

---

## 2. Passo a Passo para Subir o Ambiente

1. **Clone o repositório e acesse a pasta do projeto:**
   ```bash
   git clone <url-do-repositorio>
   cd qabank-app
   ```

2. **(Opcional) Configure variáveis de ambiente locais:**
   O `docker-compose.yml` já possui valores default seguros para desenvolvimento local. Caso queira customizá-los:
   ```bash
   cp .env.example .env
   ```

3. **Construa as imagens e suba todos os containers:**
   ```bash
   docker compose up -d --build
   ```
   > Na primeira execução, o Docker fará o download das imagens base e das dependências Gradle e npm dentro dos builds multi-stage. Isso pode levar alguns minutos.

4. **Aguarde os healthchecks ficarem `healthy`:**
   ```bash
   docker compose ps
   ```
   Todos os serviços (`mysql`, `wiremock`, `backend`, `frontend` e `dozzle`) devem aparecer como `Up` (e com status `(healthy)` nos serviços que possuem healthcheck).

5. **Valide no navegador:**
   - **Aplicação Web (Status do Ambiente):** http://localhost:3000
   - **Swagger UI:** http://localhost:8080/swagger-ui.html
   - **WireMock Mappings:** http://localhost:8081/__admin/mappings
   - **Dozzle (Logs em Tempo Real):** http://localhost:8088

---

## 3. Troubleshooting Comum

### Conflito de portas (`3000`, `8080`, `3306`, `8081` ou `8088`)
Se aparecer o erro `Bind for 0.0.0.0:<porta> failed: port is already allocated`:
- No Windows (PowerShell), descubra qual processo ocupa a porta (ex.: `3306`):
  ```powershell
  Get-NetTCPConnection -LocalPort 3306 | Select-Object LocalAddress, LocalPort, OwningProcess
  Get-Process -Id <OwningProcess>
  ```
- Encerre o serviço conflitante (ex.: um MySQL local já rodando na `3306`) ou ajuste as portas no arquivo `.env`.

### Problemas com Docker Desktop / WSL 2 no Windows
- Certifique-se de que o Docker Desktop está **Running** (ícone verde na bandeja do sistema).
- Em *Settings → General*, confirme que **Use the WSL 2 based engine** está ativado.
- Se o build falhar com erro de rede ou relógio dessincronizado, reinicie o WSL no PowerShell como administrador:
  ```powershell
  wsl --shutdown
  ```
  Em seguida, abra novamente o Docker Desktop.
- Caso clone o projeto dentro do Windows com CRLF, certifique-se de manter quebras de linha LF em scripts ou configurações se necessário.

### Reset de volumes e banco de dados (MySQL / Flyway)
Se você alterou credenciais do MySQL no `.env` depois da primeira subida ou quer recriar o banco e reaplicar todas as migrations do Flyway do zero:
```bash
docker compose down -v
docker compose up -d --build
```
> **Atenção:** A flag `-v` remove o volume `mysql_data`, apagando os dados locais do banco.

### Como visualizar logs de um serviço específico
Além do **Dozzle** (http://localhost:8088), você pode inspecionar diretamente pelo terminal:
```bash
docker compose logs -f backend
docker compose logs --tail=50 mysql
```
