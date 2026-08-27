'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Leaf, UserRound } from 'lucide-react';

import { primaryNavigation } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const focused = pathname.startsWith('/onboarding');

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col bg-background/95 shadow-[0_0_60px_hsl(var(--primary)/0.05)]">
        <header className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-10 sm:pt-7">
          <Link href="/" className="flex items-center gap-3" aria-label="Gym Companion home">
            <span className="relative flex h-10 w-10 rotate-[-3deg] items-center justify-center rounded-[14px] bg-primary text-primary-foreground shadow-card">
              <Leaf size={19} strokeWidth={2.4} />
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-background bg-accent" />
            </span>
            <span className="text-sm font-bold tracking-[-0.02em] text-primary">Gym Companion</span>
          </Link>
          <div className="flex items-center gap-2 text-primary">
            <Link
              href="/settings"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border/60 bg-card hover:bg-secondary"
              aria-label="Open settings"
            >
              <UserRound size={21} strokeWidth={1.8} />
            </Link>
          </div>
        </header>

        <main className={cn('flex-1 px-5 sm:px-10', focused ? 'pb-10' : 'pb-28')}>{children}</main>

        {!focused && (
          <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-2xl border-t border-border/60 bg-card/95 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl">
            <div className="mx-auto grid max-w-xl grid-cols-4 gap-1">
              {primaryNavigation.map(({ label, href, icon: Icon }) => {
                const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[0.68rem] font-bold transition-colors',
                      active
                        ? 'text-primary after:absolute after:bottom-0 after:h-1 after:w-5 after:rounded-full after:bg-accent'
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
        )}
      </div>
    </div>
  );
}
