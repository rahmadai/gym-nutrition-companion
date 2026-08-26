import { getNextWorkoutDay } from '@/lib/workout-engine';
import { withCurrentUser } from '@/lib/server/api';
import { getOrCreateWorkoutPlan, listWorkoutSessions } from '@/lib/server/workouts';

export async function GET() {
  return withCurrentUser(async (userId) => {
    const plan = await getOrCreateWorkoutPlan(userId);
    const sessions = await listWorkoutSessions(userId);
    const completed = sessions
      .filter(({ session }) => session.status === 'completed')
      .map(({ session, day }) => ({
        workoutDayKey: day.dayKey,
        completedAt: session.completedAt?.toISOString() ?? '',
      }));
    return { plan, nextWorkoutDay: getNextWorkoutDay(plan, completed) };
  });
}

export async function POST() {
  return GET();
}
