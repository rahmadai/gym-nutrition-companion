export type HealthStatus = 'ok' | 'degraded';

export type HealthPayload = {
  status: HealthStatus;
  service: 'gym-companion-web';
  timestamp: string;
  database: 'connected' | 'not_configured' | 'unavailable';
};

export function buildHealthPayload(
  database: HealthPayload['database'] = 'not_configured',
): HealthPayload {
  return {
    status: database === 'unavailable' ? 'degraded' : 'ok',
    service: 'gym-companion-web',
    timestamp: new Date().toISOString(),
    database,
  };
}
