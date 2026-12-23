import { useCallback, useEffect, useState } from 'react';
import './StatusPage.css';

type ServiceHealthState = 'online' | 'offline' | 'loading';

interface SystemStatusPayload {
  backend: string;
  database: string;
  externalGateway: string;
  requestId: string;
  timestamp?: string;
}

interface StatusCardItem {
  id: string;
  name: string;
  meta: string;
  state: ServiceHealthState;
}

const QUICK_LINKS = [
  {
    id: 'swagger',
    label: 'Swagger UI',
    description: 'Documentação OpenAPI da API (:8080)',
    href: 'http://localhost:8080/swagger-ui.html',
  },
  {
    id: 'wiremock',
    label: 'WireMock Mappings',
    description: 'Stubs do gateway externo (:8081)',
    href: 'http://localhost:8081/__admin/mappings',
  },
  {
    id: 'dozzle',
    label: 'Dozzle Logs',
    description: 'Logs JSON em tempo real (:8088)',
    href: 'http://localhost:8088',
  },
] as const;

function toHealthState(value?: string): ServiceHealthState {
  return value?.toUpperCase() === 'UP' ? 'online' : 'offline';
}

function getBadgeLabel(state: ServiceHealthState): string {
  if (state === 'loading') return 'Verificando...';
  return state === 'online' ? 'Online' : 'Offline';
}

export function StatusPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [backendState, setBackendState] = useState<ServiceHealthState>('loading');
  const [mysqlState, setMysqlState] = useState<ServiceHealthState>('loading');
  const [wiremockState, setWiremockState] = useState<ServiceHealthState>('loading');
  const [requestId, setRequestId] = useState<string>('');
  const [lastCheckedAt, setLastCheckedAt] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    setBackendState('loading');
    setMysqlState('loading');
    setWiremockState('loading');

    try {
      const response = await fetch('/api/v1/system/status', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      const headerRequestId = response.headers.get('X-Request-Id') ?? '';

      if (!response.ok) {
        setBackendState('offline');
        setMysqlState('offline');
        setWiremockState('offline');
        setRequestId(headerRequestId || 'indisponível');
        setErrorMessage(
          `Não foi possível consultar o backend (HTTP ${response.status}). Verifique se o serviço está em execução.`
        );
        return;
      }

      const data = (await response.json()) as SystemStatusPayload;
      setBackendState(toHealthState(data.backend));
      setMysqlState(toHealthState(data.database));
      setWiremockState(toHealthState(data.externalGateway));
      setRequestId(data.requestId || headerRequestId || 'indisponível');
      setLastCheckedAt(
        data.timestamp ? new Date(data.timestamp).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')
      );
    } catch {
      setBackendState('offline');
      setMysqlState('offline');
      setWiremockState('offline');
      setRequestId('indisponível');
      setErrorMessage(
        'Backend inacessível no momento. Verifique se os containers estão ativos e tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const services: StatusCardItem[] = [
    {
      id: 'frontend',
      name: 'Frontend',
      meta: 'React + Nginx (:3000)',
      state: 'online',
    },
    {
      id: 'backend',
      name: 'Backend',
      meta: 'Spring Boot API (:8080)',
      state: backendState,
    },
    {
      id: 'mysql',
      name: 'MySQL',
      meta: 'Banco Relacional (:3306)',
      state: mysqlState,
    },
    {
      id: 'wiremock',
      name: 'WireMock',
      meta: 'Gateway Externo (:8081)',
      state: wiremockState,
    },
  ];

  return (
    <div className="status-page-root">
      <div className="page-shell">
        <header className="header" role="banner">
          <span className="brand-pill" data-testid="stage-pill">
            SETUP · Walking Skeleton
          </span>
          <h1 data-testid="page-title">QA Bank Lab — Ambiente Pronto</h1>
          <p className="subtitle">
            Painel de verificação ponta a ponta da infraestrutura containerizada (Frontend, Proxy Nginx,
            Backend Spring Boot, MySQL 8 e WireMock).
          </p>
        </header>

        <main aria-busy={loading}>
          <section
            className="panel"
            aria-labelledby="status-heading"
            aria-live="polite"
            data-testid="status-section"
          >
            <div className="panel-header">
              <h2 id="status-heading" className="panel-title">
                Status dos Serviços
              </h2>
              <button
                type="button"
                className="retry-button"
                onClick={() => void checkStatus()}
                disabled={loading}
                aria-label="Testar conexão novamente com o backend e dependências"
                data-testid="retry-connection-button"
              >
                {loading ? 'Verificando...' : 'Testar Conexão novamente'}
              </button>
            </div>

            {errorMessage && (
              <div
                className="error-banner"
                role="alert"
                data-testid="connection-error-banner"
              >
                {errorMessage}
              </div>
            )}

            <div className="status-grid" role="list" aria-label="Lista de status dos serviços">
              {services.map((service) => (
                <article
                  key={service.id}
                  className="status-card"
                  role="listitem"
                  aria-label={`${service.name}: ${getBadgeLabel(service.state)}`}
                  data-testid={`status-card-${service.id}`}
                >
                  <div className="status-card-top">
                    <span className="service-name">{service.name}</span>
                  </div>
                  <span className="service-meta">{service.meta}</span>
                  <span
                    className={`status-badge status-badge--${service.state}`}
                    data-testid={`status-badge-${service.id}`}
                  >
                    <span className="status-dot" aria-hidden="true" />
                    {getBadgeLabel(service.state)}
                  </span>
                </article>
              ))}
            </div>

            <div className="trace-bar" data-testid="trace-metadata">
              <div className="trace-item">
                <span className="trace-label">requestId:</span>
                <code className="trace-value" data-testid="request-id-value">
                  {loading ? 'carregando...' : requestId || 'indisponível'}
                </code>
              </div>
              {lastCheckedAt && (
                <div className="trace-item">
                  <span className="trace-label">Última verificação:</span>
                  <span data-testid="last-checked-value">{lastCheckedAt}</span>
                </div>
              )}
            </div>
          </section>

          <section
            className="panel"
            style={{ marginTop: '1.5rem' }}
            aria-labelledby="quick-links-heading"
            data-testid="quick-links-section"
          >
            <div className="panel-header" style={{ marginBottom: '1rem' }}>
              <h2 id="quick-links-heading" className="panel-title">
                Links Rápidos de Observabilidade e Ferramentas
              </h2>
            </div>

            <nav className="links-grid" aria-label="Links rápidos das ferramentas do ambiente">
              {QUICK_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="quick-link"
                  aria-label={`Abrir ${link.label} em nova aba`}
                  data-testid={`quick-link-${link.id}`}
                >
                  <span className="quick-link-title">{link.label} ↗</span>
                  <span className="quick-link-desc">{link.description}</span>
                </a>
              ))}
            </nav>
          </section>
        </main>

        <footer className="footer" role="contentinfo">
          QA Bank Lab · Infraestrutura de Testes e Engenharia de QA
        </footer>
      </div>
    </div>
  );
}
