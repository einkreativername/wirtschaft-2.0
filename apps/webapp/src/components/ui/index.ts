/**
 * Barrel-Export für shadcn/ui-Komponenten.
 * Stabile Oberfläche: importiere immer von hier, nie direkt aus dem File.
 * Beispiel: `import { Button } from '@/components/ui'`
 *
 * Mirror: apps/webapp/src/components/registry.ts (Single Source of Truth)
 */

export { Button, buttonVariants, type ButtonProps } from './button.js';
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from './card.js';
export { Input, type InputProps } from './input.js';
export { Label } from './label.js';
export { Skeleton } from './skeleton.js';
export { Badge, badgeVariants, type BadgeProps } from './badge.js';
export { Toaster } from './sonner.js';
export { X } from '../icons.js';
export { CookieConsent } from '../CookieConsent.js';
export { BetaBanner } from '../BetaBanner.js';
