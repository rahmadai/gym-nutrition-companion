import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { getAttributionText, WORKOUT_GUIDE_ATTRIBUTION } from '@/lib/exercise-library';

export default function LicensesAttributionPage() {
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <div className="flex items-center gap-3">
        <Link href="/settings" aria-label="Back to settings">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Settings
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-primary">
            Licenses &amp; Attribution
          </h1>
        </div>
      </div>
      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-xl font-semibold text-primary">Workout Guide</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{getAttributionText()}</p>
        </div>
        <div className="space-y-2 text-sm leading-6">
          <p>
            <a
              className="font-semibold text-primary underline"
              href={WORKOUT_GUIDE_ATTRIBUTION.source}
            >
              Workout Guide project
            </a>{' '}
            · package {WORKOUT_GUIDE_ATTRIBUTION.packageVersion}
          </p>
          <p>
            Visual assets:{' '}
            <a
              className="font-semibold text-primary underline"
              href={WORKOUT_GUIDE_ATTRIBUTION.assetLicenseUrl}
            >
              {WORKOUT_GUIDE_ATTRIBUTION.assetLicense}
            </a>
          </p>
          <p>
            Creator:{' '}
            <a
              className="font-semibold text-primary underline"
              href={WORKOUT_GUIDE_ATTRIBUTION.creatorUrl}
            >
              {WORKOUT_GUIDE_ATTRIBUTION.creator}
            </a>
          </p>
        </div>
      </Card>
    </div>
  );
}
