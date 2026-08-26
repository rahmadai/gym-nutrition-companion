import { Progress } from '@/components/ui/progress';
import {
  formatNumber,
  progressPercent,
  type NutritionMetricView,
} from '@/lib/nutrition/presentation';

export function MetricProgress({ metric }: { metric: NutritionMetricView }) {
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {metric.label}
        </span>
        <span className="text-sm text-muted-foreground">
          <strong className="text-2xl font-semibold tracking-tight text-primary">
            {formatNumber(metric.current)}
          </strong>{' '}
          {metric.target === null
            ? 'Target not set'
            : `/ ${formatNumber(metric.target)} ${metric.unit}`}
        </span>
      </div>
      <Progress value={progressPercent(metric.current, metric.target)} />
    </div>
  );
}
