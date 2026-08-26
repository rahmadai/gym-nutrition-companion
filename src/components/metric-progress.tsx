import { Progress } from '@/components/ui/progress';
import { percentage, type DailyMetric } from '@/lib/dashboard';

export function MetricProgress({ metric }: { metric: DailyMetric }) {
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {metric.label}
        </span>
        <span className="text-sm text-muted-foreground">
          <strong className="text-2xl font-semibold tracking-tight text-primary">
            {metric.current.toLocaleString()}
          </strong>{' '}
          / {metric.target.toLocaleString()} {metric.unit}
        </span>
      </div>
      <Progress value={percentage(metric.current, metric.target)} />
    </div>
  );
}
