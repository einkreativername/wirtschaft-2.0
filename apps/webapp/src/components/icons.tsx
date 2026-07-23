/**
 * Tiny Icon-Components als SVG für Buttons (statt Material Symbols für Performance).
 * Material Symbols bleibt für decorative-content, aber für funktionale Icons
 * (z.B. Close-Button) lieber explicit SVG.
 */
interface IconProps {
  className?: string;
  size?: number;
  'aria-hidden'?: boolean;
}

export function X({ className, size = 16, 'aria-hidden': ariaHidden = true }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={ariaHidden}
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}
