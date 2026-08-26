import { describe, expect, it } from 'vitest';
import { aggregateMeals, localDateFor, localDatesEnding, rollingSummary } from './summaries';
const item={name:'meal',servingDescription:'',caloriesKcal:500,proteinG:30,carbsG:40,fatG:20,provenance:{source:'user' as const}};
const target={bmrKcal:1500,tdeeKcal:2000,calorieTargetKcal:2200,proteinTargetG:100,carbsTargetG:200,fatTargetG:70,status:'ready' as const,bmrSource:'mifflin-st-jeor' as const,provenance:{source:'calculated' as const}};
describe('nutrition reporting',()=>{
 it('uses local dates across UTC boundaries and DST',()=>{ expect(localDateFor('2026-03-08T07:30:00Z','America/Los_Angeles')).toBe('2026-03-07'); expect(localDateFor('2026-03-08T08:30:00Z','America/Los_Angeles')).toBe('2026-03-08'); });
 it('aggregates confirmed meal items with separate target gap and intake-minus-TDEE balance',()=>{ const r=aggregateMeals([{eatenAt:'2026-08-26T12:00:00Z',foodItems:[item]}],'2026-08-26','UTC',target); expect(r.caloriesKcal).toBe(500); expect(r.targetGapKcal).toBe(-1700); expect(r.energyBalanceKcal).toBe(-1500); });
 it('does not infer completion and excludes incomplete days from averages',()=>{ const open=aggregateMeals([],'2026-08-25','UTC',target); const complete={...aggregateMeals([{eatenAt:'2026-08-26T12:00:00Z',foodItems:[item]}],'2026-08-26','UTC',target),'trackingState':'COMPLETE' as const}; const r=rollingSummary([open,complete]); expect(open.trackingState).toBe('OPEN'); expect(r.completeDayCount).toBe(1); expect(r.averageIntakeKcal).toBe(500); expect(r.reliable).toBe(false); });
 it('never fills missing local days with zero',()=>{ expect(localDatesEnding('2026-08-26')).toEqual(['2026-08-20','2026-08-21','2026-08-22','2026-08-23','2026-08-24','2026-08-25','2026-08-26']); });
});
