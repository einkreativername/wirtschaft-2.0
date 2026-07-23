import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface TabsProps {
  value: string;
  children: ReactNode;
  className?: string;
}

export function Tabs({ value, children, className }: TabsProps) {
  return (
    <div className={className} data-tabs-root data-value={value}>
      {children}
    </div>
  );
}

interface TabsListProps {
  children: ReactNode;
  className?: string;
}

export function TabsList({ children, className }: TabsListProps) {
  return (
    <div className={cn('inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground', className)}>
      {children}
    </div>
  );
}

interface TabsTriggerProps {
  value: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}

export function TabsTrigger({ value, onClick, children, className }: TabsTriggerProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-tab-trigger={value}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'data-[active=true]:bg-background data-[active=true]:text-foreground data-[active=true]:shadow-sm',
        className
      )}
    >
      {children}
    </button>
  );
}
