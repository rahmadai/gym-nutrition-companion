import type { LucideIcon } from 'lucide-react';
import { Dumbbell, Home, LineChart, Utensils } from 'lucide-react';

export type NavigationItem = {
  label: string;
  href: '/' | '/workout' | '/food' | '/progress';
  icon: LucideIcon;
};

export const primaryNavigation: NavigationItem[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Workout', href: '/workout', icon: Dumbbell },
  { label: 'Food', href: '/food', icon: Utensils },
  { label: 'Progress', href: '/progress', icon: LineChart },
];
