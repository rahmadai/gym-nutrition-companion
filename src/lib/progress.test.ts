import { describe, expect, it } from 'vitest';

import type { RollingNutritionSummary } from './nutrition/types';
import { progressChartDays, progressMetrics } from './progress';

const weekly = {
  startDate: '2026-08-24',
  endDate: '2026-08-30',
  timezone: 'UTC',
  averageIntakeKcal: 1960,
  averageProteinG: 127,
  averageCarbsG: 200,
  averageFatG: 60,
  averageEnergyBalanceKcal: -330,
  completeDayCount: 4,
  minimumCompleteDays: 3,
  reliable: true,
  days: [{ target: { proteinTargetG: 135 } }],
} as RollingNutritionSummary;

describe('progress metrics', () => {
  it('derives live weekly nutrition and workout metrics', () => {
    const metrics = progressMetrics(
      weekly,
      [
        { session: { startedAt: '2026-08-25T10:00:00.000Z', status: 'completed' } },
        { session: { startedAt: '2026-08-31T10:00:00.000Z', status: 'completed' } },
        { session: { startedAt: '2026-08-26T10:00:00.000Z', status: 'in_progress' } },
      ],
      73.2,
    );

    expect(metrics).toEqual({
      completedWorkouts: 1,
      targetProtein: 135,
      proteinPercent: 94,
      currentWeightKg: 73.2,
      averageIntakeKcal: 1960,
      averageEnergyBalanceKcal: -330,
      reliable: true,
      completeDayCount: 4,
    });
  });

  it('includes only days with real energy balance data in the chart', () => {
    expect(
      progressChartDays({
        ...weekly,
        days: [
          { date: '2026-08-24', energyBalanceKcal: null },
          { date: '2026-08-25', energyBalanceKcal: -220 },
          { date: '2026-08-26', energyBalanceKcal: 0 },
        ] as RollingNutritionSummary['days'],
      }),
    ).toHaveLength(2);
  });
});
