import { useLayoutEffect, useRef, type ReactNode, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Journey } from './useJourney';
// One live heading per room. It remains selectable and readable with no scene.
export function WaterTitle({ children }: { children: string }) {
  return <h1 className="water-title" key={children}>{children}</h1>;
}
export function BuildIcon() {
  return (
    <svg
      className="layers"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m3 15 9 5 9-5" />
      <path d="m3 11 9 5 9-5" />
      <path d="m3 7 9 5 9-5-9-5Z" />
    </svg>
  );
}
export function External({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a tabIndex={0} href={to} className="external">
      {children}
      <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}
export type ChapterProps = { journey: Journey };

// A detail view replaces its own opener. Restore it before paint only if
// focus fell back to the page or WebKit's enclosing reading region.
export function useDetailReturn(open: boolean, fallback?: string) {
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (wasOpen.current && !open && (focused === document.body || focused?.id === 'bio')) {
      const target = button.current ?? (fallback ? document.querySelector<HTMLElement>(fallback) : null);
      target?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open, fallback]);
  return button;
}

type RangeProps = {
  label: string;
  min?: number;
  max: number;
  value: number;
  description: string;
  change: (value: number) => void;
};

// Let the native range input handle focus, touch and keyboard semantics.
// Feed the same normalized value to the track fill in both browser engines.
export function Range({ label, min = 0, max, value, description, change }: RangeProps) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      aria-label={label}
      aria-valuetext={description}
      value={value}
      style={{ '--amount': (100 * (value - min)) / (max - min) + '%' } as CSSProperties}
      onChange={(event) => change(event.currentTarget.valueAsNumber)}
    />
  );
}
