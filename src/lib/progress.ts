import type { RollingNutritionSummary } from './nutrition/types';

type WorkoutHistoryRow = {
  session: { startedAt: string; status: string };
};

export function progressChartDays(weekly: RollingNutritionSummary) {
  return weekly.days
    .filter(
      (day): day is (typeof weekly.days)[number] & { energyBalanceKcal: number } =>
        day.energyBalanceKcal !== null,
    )
    .slice(-7);
}
export function progressMetrics(
  weekly: RollingNutritionSummary,
  workouts: WorkoutHistoryRow[],
  currentWeightKg: number | null,
) {
  const targetProtein = weekly.days.find((day) => day.target)?.target?.proteinTargetG ?? null;
  const workoutStart = new Date(`${weekly.startDate}T00:00:00Z`).getTime();
  const workoutEnd = new Date(`${weekly.endDate}T23:59:59.999Z`).getTime();
  const completedWorkouts = workouts.filter((row) => {
    const timestamp = new Date(row.session.startedAt).getTime();
    return (
      row.session.status === 'completed' && timestamp >= workoutStart && timestamp <= workoutEnd
    );
  }).length;
  const averageProtein = weekly.averageProteinG;
  const proteinPercent =
    averageProtein !== null && targetProtein
      ? Math.min(100, Math.round((averageProtein / targetProtein) * 100))
      : null;

  return {
    completedWorkouts,
    targetProtein,
    proteinPercent,
    currentWeightKg,
    averageIntakeKcal: weekly.averageIntakeKcal,
    averageEnergyBalanceKcal: weekly.averageEnergyBalanceKcal,
    reliable: weekly.reliable,
    completeDayCount: weekly.completeDayCount,
  };
}
