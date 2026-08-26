import Link from 'next/link';
import { ArrowRight, Settings } from 'lucide-react';

import { Card } from '@/components/ui/card';

export default function SettingsPage() {
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <div className="flex items-center gap-3">
        <Settings className="text-primary" size={24} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Account
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Settings</h1>
        </div>
      </div>
      <Card className="p-0">
        <Link
          href="/settings/licenses-attribution"
          className="flex min-h-16 items-center justify-between gap-4 p-5 font-semibold text-primary"
        >
          <span>Licenses &amp; Attribution</span>
          <ArrowRight size={18} />
        </Link>
      </Card>
    </div>
  );
}
