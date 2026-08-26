import { withCurrentUser, validationError } from '@/lib/server/api';
import { setDailyComplete, validateCalendarDate, validateTimezone } from '@/lib/server/nutrition';
export async function POST(request: Request) { const url = new URL(request.url); try { const date = validateCalendarDate(url.searchParams.get('date') ?? ''); const timezone = validateTimezone(url.searchParams.get('timezone')); return withCurrentUser((userId) => setDailyComplete(userId, date, timezone)); } catch (e) { return validationError(e instanceof Error ? e.message : 'Invalid request'); } }
