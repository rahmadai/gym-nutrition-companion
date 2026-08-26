import { Progress } from '@/components/ui/progress';
import {
  formatNumber,
  progressPercent,
  type NutritionMetricView,
} from '@/lib/nutrition/presentation';

export function NutritionProgress({ metric }: { metric: NutritionMetricView }) {
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {metric.label}
        </span>
        <span className="text-right text-sm text-muted-foreground">
          <strong className="text-2xl font-semibold tracking-tight text-primary">
            {formatNumber(metric.current)}
          </strong>{' '}
          {metric.unit}
          {metric.target === null ? (
            <span className="block text-xs">Target not set</span>
          ) : (
            <>
              {' '}
              / {formatNumber(metric.target)} {metric.unit}
            </>
          )}
        </span>
      </div>
      <Progress
        value={progressPercent(metric.current, metric.target)}
        aria-label={`${metric.label} progress`}
      />
    </div>
  );
}
