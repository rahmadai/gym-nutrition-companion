'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, UserRound } from 'lucide-react';

import { primaryNavigation } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col bg-background">
        <header className="flex items-center justify-between px-5 pb-3 pt-6 sm:px-10">
          <Link href="/" className="flex items-center gap-3" aria-label="Gym Companion home">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">
              GC
            </span>
            <span className="font-semibold tracking-tight text-primary">Gym Companion</span>
          </Link>
          <div className="flex items-center gap-2 text-primary">
            <button
              className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-muted"
              aria-label="Notifications"
            >
              <Bell size={21} strokeWidth={1.8} />
            </button>
            <Link
              href="/onboarding"
              className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-muted"
              aria-label="Open profile setup"
            >
              <UserRound size={21} strokeWidth={1.8} />
            </Link>
          </div>
        </header>

        <main className="flex-1 px-5 pb-28 sm:px-10">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-2xl border-t border-border/70 bg-background/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <div className="mx-auto grid max-w-xl grid-cols-4 gap-1">
            {primaryNavigation.map(({ label, href, icon: Icon }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon size={20} strokeWidth={active ? 2.5 : 1.9} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
