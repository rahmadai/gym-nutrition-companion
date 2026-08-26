import { describe, expect, it } from 'vitest';

import { buildHealthPayload } from './health';

describe('buildHealthPayload', () => {
  it('reports an ok service when the database is not configured locally', () => {
    const payload = buildHealthPayload();

    expect(payload.status).toBe('ok');
    expect(payload.service).toBe('gym-companion-web');
    expect(payload.database).toBe('not_configured');
    expect(Number.isNaN(Date.parse(payload.timestamp))).toBe(false);
  });

  it('reports degraded when the database is unavailable', () => {
    expect(buildHealthPayload('unavailable').status).toBe('degraded');
  });
});
