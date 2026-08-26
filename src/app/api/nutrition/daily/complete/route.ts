import { withCurrentUser, validationError } from '@/lib/server/api';
import { setDailyComplete, validateTimezone } from '@/lib/server/nutrition';
export async function POST(request:Request) { const url=new URL(request.url); const date=url.searchParams.get('date'); if(!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return validationError('A local calendar date is required.'); try { return withCurrentUser(userId=>setDailyComplete(userId,date,validateTimezone(url.searchParams.get('timezone')))); } catch(e) { return validationError(e instanceof Error?e.message:'Invalid request'); } }
