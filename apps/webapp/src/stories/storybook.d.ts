/**
 * Ambient stub for @storybook/react's CSF3 types.
 *
 * No Storybook runtime is installed in this project — *.stories.tsx files
 * here serve as typed component documentation ("visuelle Wahrheit" für
 * Design-Sync), not as a running Storybook instance. This stub exists only
 * so those files type-check. If Storybook is installed later, delete this
 * file and the real @storybook/react types take over.
 *
 * No top-level import/export here on purpose: that would make this a
 * module, turning `declare module` below into an augmentation of an
 * existing module (requiring one to resolve) instead of a fresh ambient
 * declaration. Inline `import('react').X` type queries avoid that.
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- shim mirrors React.ComponentType's own `any`-defaulted generic */
declare module '@storybook/react' {
  export type Meta<T extends import('react').ComponentType<any> = import('react').ComponentType<any>> = {
    title?: string;
    component?: T;
    tags?: string[];
    argTypes?: Record<string, unknown>;
    parameters?: Record<string, unknown>;
    decorators?: unknown[];
  };

  export type StoryObj<T extends import('react').ComponentType<any> = import('react').ComponentType<any>> = {
    args?: Partial<import('react').ComponentProps<T>>;
    render?: (args: Partial<import('react').ComponentProps<T>>) => import('react').ReactNode;
    parameters?: Record<string, unknown>;
  };
}
