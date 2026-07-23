/**
 * Component Registry — Single Source of Truth für wirtschaft-webapp UI.
 *
 * Lists every shadcn/ui-Komponente with: path, variants, sizes, props.
 * Use this file to discover the right Komponente, or to mirror
 * the same design in another tool.
 *
 * Convention:
 * - All paths are relative to `src/`
 * - Variants + Sizes are exactly what the Komponente's `cva` exports
 * - `since` is the version that introduced the Komponente
 *
 * If you add a Komponente, add it here too.
 */

export interface ComponentVariant {
  name: string;
  description?: string;
  className?: string;
}

export interface ComponentSize {
  name: string;
  description?: string;
}

export interface ComponentProp {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: string;
  description?: string;
}

export interface ComponentEntry {
  name: string;
  path: string;
  description: string;
  since: string;
  variants?: ComponentVariant[];
  sizes?: ComponentSize[];
  props: ComponentProp[];
  storybook?: string; // path to .stories.tsx
}

export const REGISTRY: ComponentEntry[] = [
  {
    name: 'Button',
    path: 'components/ui/button.tsx',
    description: 'Primary interactive element. 6 variants × 4 sizes.',
    since: '0.1.0',
    variants: [
      { name: 'default', description: 'Primary brand-color button' },
      { name: 'destructive', description: 'Destructive action (delete, cancel)' },
      { name: 'outline', description: 'Secondary outlined' },
      { name: 'secondary', description: 'Secondary muted' },
      { name: 'ghost', description: 'No background, hover-only' },
      { name: 'link', description: 'Text-only with underline' },
    ],
    sizes: [
      { name: 'default', description: 'h-10, px-4, text-sm' },
      { name: 'sm', description: 'h-9, px-3' },
      { name: 'lg', description: 'h-11, px-8' },
      { name: 'icon', description: 'h-10 w-10 square' },
    ],
    props: [
      { name: 'variant', type: '"default" | "destructive" | "outline" | "secondary" | "ghost" | "link"', required: false, defaultValue: '"default"' },
      { name: 'size', type: '"default" | "sm" | "lg" | "icon"', required: false, defaultValue: '"default"' },
      { name: 'asChild', type: 'boolean', required: false, defaultValue: 'false', description: 'Render as Slot (for Link etc.)' },
    ],
    storybook: 'stories/Button.stories.tsx',
  },
  {
    name: 'Card',
    path: 'components/ui/card.tsx',
    description: 'Surface container. Composed of CardHeader/CardTitle/CardDescription/CardContent/CardFooter.',
    since: '0.1.0',
    props: [
      { name: 'className', type: 'string', required: false },
    ],
    storybook: 'stories/Card.stories.tsx',
  },
  {
    name: 'Input',
    path: 'components/ui/input.tsx',
    description: 'Single-line text input. With focus-ring + disabled-state.',
    since: '0.1.0',
    props: [
      { name: 'type', type: 'string', required: false, defaultValue: '"text"' },
      { name: 'placeholder', type: 'string', required: false },
      { name: 'disabled', type: 'boolean', required: false, defaultValue: 'false' },
    ],
  },
  {
    name: 'Label',
    path: 'components/ui/label.tsx',
    description: 'Form-label with peer-disabled-aware styling.',
    since: '0.1.0',
    props: [
      { name: 'htmlFor', type: 'string', required: true, description: 'Associate with input id' },
    ],
  },
  {
    name: 'Skeleton',
    path: 'components/ui/skeleton.tsx',
    description: 'Loading-state placeholder with pulse animation.',
    since: '0.1.0',
    props: [
      { name: 'className', type: 'string', required: false },
    ],
  },
  {
    name: 'Badge',
    path: 'components/ui/badge.tsx',
    description: 'Status indicator. 5 variants.',
    since: '0.1.0',
    variants: [
      { name: 'default', description: 'Primary brand-color' },
      { name: 'secondary', description: 'Muted' },
      { name: 'outline', description: 'Outlined' },
      { name: 'success', description: 'Green (success state)' },
      { name: 'warning', description: 'Yellow (warning state)' },
    ],
    props: [
      { name: 'variant', type: '"default" | "secondary" | "outline" | "success" | "warning"', required: false, defaultValue: '"default"' },
    ],
  },
  {
    name: 'Toaster',
    path: 'components/ui/sonner.tsx',
    description: 'Sonner-toast notifications with M3-token-aware classNames.',
    since: '0.1.0',
    props: [],
  },
  {
    name: 'ErrorBoundary',
    path: 'components/ErrorBoundary.tsx',
    description: 'Class-component that catches React-Tree crashes with Reset-Button.',
    since: '0.1.0',
    props: [
      { name: 'children', type: 'ReactNode', required: true },
    ],
  },
  {
    name: 'PageTransition',
    path: 'components/PageTransition.tsx',
    description: 'Wraps Page-Content with Framer-Motion Fade+Slide-In.',
    since: '0.1.0',
    props: [
      { name: 'children', type: 'ReactNode', required: true },
      { name: 'routeKey', type: 'string', required: true, description: 'Unique key per route (location.pathname)' },
    ],
  },
  {
    name: 'SkipToContent',
    path: 'components/SkipToContent.tsx',
    description: 'A11y-WCAG 2.4.1 keyboard-navigation skip-link.',
    since: '0.1.0',
    props: [],
  },
  {
    name: 'MapView',
    path: 'components/map/MapView.tsx',
    description: 'MapLibre-Wrapper with OpenFreeMap Liberty Style.',
    since: '0.1.0',
    props: [
      { name: 'center', type: '{ lat: number; lng: number }', required: true },
      { name: 'zoom', type: 'number', required: false, defaultValue: '9' },
      { name: 'onMapReady', type: '(map: MapLibreMap) => void', required: false },
      { name: 'children', type: '(map: MapLibreMap) => ReactNode', required: false },
    ],
  },
  {
    name: 'PinLayer',
    path: 'components/map/PinLayer.tsx',
    description: 'Map-Pin layer with HTML-Marker + Material-Symbol location_on icon.',
    since: '0.1.0',
    props: [
      { name: 'map', type: 'MapLibreMap | null', required: true },
      { name: 'pins', type: 'MapPin[]', required: true },
    ],
  },
  {
    name: 'UserLocationMarker',
    path: 'components/map/UserLocationMarker.tsx',
    description: 'Blue pulsing dot for user geolocation.',
    since: '0.1.0',
    props: [
      { name: 'map', type: 'MapLibreMap | null', required: true },
      { name: 'lat', type: 'number', required: true },
      { name: 'lng', type: 'number', required: true },
    ],
  },
  {
    name: 'AppShell',
    path: 'components/layout/AppShell.tsx',
    description: 'Sticky-Header (with blur on scroll) + Main-Container. All pages wrapped.',
    since: '0.1.0',
    props: [
      { name: 'children', type: 'ReactNode', required: true },
    ],
  },
  {
    name: 'ThemeProvider',
    path: 'components/theme/ThemeProvider.tsx',
    description: 'next-themes wrapper (light/dark/system, localStorage-persistent).',
    since: '0.1.0',
    props: [
      { name: 'children', type: 'ReactNode', required: true },
    ],
  },
  {
    name: 'ThemeToggle',
    path: 'components/theme/ThemeToggle.tsx',
    description: '3-State cycle: light → dark → system → light.',
    since: '0.1.0',
    props: [],
  },
  {
    name: 'BrandToggle',
    path: 'components/theme/BrandToggle.tsx',
    description: '2-State switch: forest ↔ emerald (sets data-brand on <html>).',
    since: '0.1.0',
    props: [],
  },
];

/**
 * Helper: find a Component-Entry by name.
 */
export function getComponent(name: string): ComponentEntry | undefined {
  return REGISTRY.find((c) => c.name === name);
}

/**
 * Helper: list all Components as names.
 */
export function listComponentNames(): string[] {
  return REGISTRY.map((c) => c.name);
}
