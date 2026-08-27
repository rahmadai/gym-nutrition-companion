import { withCurrentUser, validationError } from '@/lib/server/api';
import { getDailyMeals, validateCalendarDate, validateTimezone } from '@/lib/server/nutrition';

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const timezone = validateTimezone(url.searchParams.get('timezone'));
    const requestedDate = url.searchParams.get('date');
    const date = validateCalendarDate(
      requestedDate ??
        new Intl.DateTimeFormat('en-CA', {
          timeZone: timezone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date()),
    );
    return withCurrentUser(async (userId) => ({
      meals: await getDailyMeals(userId, date, timezone),
    }));
  } catch (error) {
    return validationError(error instanceof Error ? error.message : 'Invalid request');
  }
}
