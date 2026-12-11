import { ArrowRight, CalendarDays } from 'lucide-react';

interface NavbarProps {
  onJump: () => void;
  jumpLabel: string;
  onLogoClick?: () => void;
  hideJump?: boolean;
}

export function Navbar({
  onJump,
  jumpLabel,
  onLogoClick,
  hideJump = false,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-shuu-900/10 bg-bone/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex cursor-pointer items-baseline gap-2.5 text-left focus:outline-none"
        >
          <span className="text-lg font-black tracking-[-0.04em] text-shuu-950">
            SHUU
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-shuu-900/70">
            CAMERA RENTALS
          </span>
        </button>

        {!hideJump && (
          <button
            type="button"
            onClick={onJump}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-shuu-900/15 bg-white/80 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-shuu-950 transition-colors hover:border-shuu-900/40 hover:bg-shuu-50"
          >
            <CalendarDays className="h-3.5 w-3.5 text-shuu-900" />
            <span>{jumpLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 text-shuu-900" />
          </button>
        )}
      </div>
    </header>
  );
}
