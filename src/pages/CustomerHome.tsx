import { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowRight, ArrowUp, CalendarDays, ChevronDown } from 'lucide-react';
import { GearThumb } from '../components/GearThumb';
import { ShuuPatternBackground } from '../components/ShuuPatternBackground';
import { useRental } from '../context/RentalContext';
import { cn, php } from '../lib/format';
import type { GearItem } from '../types/rental';

interface CustomerHomeProps {
  onCheckAvailability: (gearId: string) => void;
  onBrowseAllCatalog: () => void;
}

/** How many kits get the full-bleed scroll showcase before the "explore all" band. */
const FEATURED_COUNT = 5;

interface GearShowcaseSectionProps {
  item: GearItem;
  index: number;
  total: number;
  onCheckAvailability: (gearId: string) => void;
}

function GearShowcaseSection({
  item,
  index,
  total,
  onCheckAvailability,
}: GearShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const mediaY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const textY = useTransform(scrollYProgress, [0, 1], [-14, 14]);
  const panelScale = useTransform(scrollYProgress, [0, 0.45, 1], [0.9, 1, 0.94]);
  const panelOpacity = useTransform(
    scrollYProgress,
    [0, 0.16, 0.84, 1],
    [0.35, 1, 1, 0.5],
  );

  const reversed = index % 2 === 1;
  const indexLabel = String(index + 1).padStart(2, '0');
  const totalLabel = String(total).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      id={index === 0 ? 'catalog-start' : undefined}
      className="relative flex min-h-[82dvh] items-center border-t border-shuu-900/10 py-[42px] sm:py-[60px]"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 md:grid-cols-12 md:gap-12">
        {/* Media Panel */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : { y: mediaY, scale: panelScale, opacity: panelOpacity }
          }
          className={cn(
            'will-change-transform transform-gpu md:col-span-6',
            reversed ? 'md:order-2' : 'md:order-1',
          )}
        >
          <div className="group relative overflow-hidden rounded-2xl border border-shuu-900/15 bg-shuu-950">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <GearThumb item={item} />
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-shuu-950/90 px-4 py-3 text-bone">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-shuu-400">
                {item.totalUnits} {item.totalUnits === 1 ? 'Unit' : 'Units'} Ready
              </span>
              <span className="text-xs font-semibold text-bone/80 tabular-nums">
                Deposit {php(item.depositPhp)}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Text Block */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: textY }}
          className={cn(
            'space-y-6 will-change-transform transform-gpu md:col-span-6',
            'rounded-3xl border border-shuu-900/15 bg-white/95 p-5 shadow-[0_1px_2px_rgba(11,15,12,0.05)] sm:p-7',
            reversed ? 'md:order-1' : 'md:order-2',
          )}
        >
          <div className="flex items-baseline justify-between border-b border-shuu-900/12 pb-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-shuu-900">
              {item.category}
            </span>
            <span
              className="text-3xl font-black tracking-tight text-transparent sm:text-4xl tabular-nums"
              style={{ WebkitTextStroke: '1px rgba(15, 81, 50, 0.35)' }}
            >
              {indexLabel} / {totalLabel}
            </span>
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-black tracking-[-0.03em] text-shuu-950 sm:text-5xl">
              {item.name}
            </h2>
            <p className="max-w-lg text-base leading-relaxed text-ink/75 sm:text-lg">
              {item.tagline}
            </p>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-shuu-900 tabular-nums sm:text-4xl">
              {php(item.dailyRatePhp)}
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">
              / day
            </span>
          </div>

          <ul className="divide-y divide-shuu-900/12 border-y border-shuu-900/12">
            {item.specs.slice(0, 3).map((spec) => (
              <li
                key={spec}
                className="flex items-center justify-between py-2.5 text-sm font-medium text-ink/85"
              >
                <span>{spec}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-shuu-600/60" />
              </li>
            ))}
          </ul>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onCheckAvailability(item.id)}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-shuu-900 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-bone transition-colors hover:bg-shuu-950 sm:w-auto"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Check Availability</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function CustomerHome({ onCheckAvailability, onBrowseAllCatalog }: CustomerHomeProps) {
  const { gear } = useRental();
  const featured = gear.slice(0, FEATURED_COUNT);

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog-start');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-dvh">
      <ShuuPatternBackground />

      <div className="relative z-10 pb-28">
      {/* Section 0: Hero */}
      <section
        className="flex min-h-dvh flex-col justify-between px-4 pt-4 pb-6 sm:px-6 sm:pt-6"
        style={{ minHeight: 'calc(100dvh - 3.5rem)' }}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-shuu-900/15 bg-gradient-to-br from-shuu-950 via-shuu-900 to-shuu-600 p-6 text-bone sm:p-12">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-shuu-400">
              Metro Manila · Studio &amp; Field Fleet
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-bone/75">
              Est. 2026
            </span>
          </div>

          <div className="my-auto space-y-6 py-8 sm:py-10">
            <h1 className="text-6xl font-black leading-[0.9] tracking-[-0.05em] text-bone sm:text-8xl">
              SHUU
            </h1>
            <div className="max-w-2xl space-y-3">
              <p className="text-2xl font-bold tracking-tight text-bone sm:text-4xl">
                Rent the gear. Shoot the story.
              </p>
              <p className="text-sm leading-relaxed text-bone/80 sm:text-base">
                Camera &amp; filmmaking rentals in Metro Manila — daily rates, same-day
                pickup, real units.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-bone px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-shuu-950 transition-colors hover:bg-shuu-50"
              >
                <span>Browse the catalog</span>
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onCheckAvailability(gear[0]?.id ?? '')}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-bone transition-colors hover:bg-white/20"
              >
                <CalendarDays className="h-4 w-4" />
                <span>Check availability</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bone/85">
              {gear.length} kits · Same-day rush · GCash/Maya · ₱0 hidden fees
            </p>
            <button
              type="button"
              onClick={scrollToCatalog}
              aria-label="Scroll to catalog"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 text-bone/85 transition-colors hover:bg-white/10 motion-safe:animate-bounce"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Sections 1..N: featured scroll showcase (top kits only) */}
      {featured.map((item, idx) => (
        <GearShowcaseSection
          key={item.id}
          item={item}
          index={idx}
          total={featured.length}
          onCheckAvailability={onCheckAvailability}
        />
      ))}

      {/* Final band: full catalogue, laid out like a listing */}
      <section
        id="explore-all"
        className="relative flex min-h-[82dvh] items-center border-t border-shuu-900/10 py-[42px] sm:py-[60px]"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 md:grid-cols-12 md:gap-12">
          {/* Catalogue poster panel — same frame as the listings above */}
          <div className="md:col-span-6 md:order-1">
            <div className="group relative overflow-hidden rounded-2xl border border-shuu-900/15 bg-shuu-950">
              <div className="aspect-[5/4] w-full overflow-hidden">
                <img
                  src="/gear/catalog-sheet.webp"
                  alt="SHUU full catalogue — all 12 kits with daily rates"
                  width={1350}
                  height={1080}
                  loading="lazy"
                  className="block h-full w-full object-cover"
                />
              </div>

              <div className="flex items-center justify-between border-t border-white/10 bg-shuu-950/90 px-4 py-3 text-bone">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-shuu-400">
                  Full fleet · {gear.length} kits
                </span>
                <span className="text-xs font-semibold text-bone/80 tabular-nums">
                  {php(Math.min(...gear.map((item) => item.dailyRatePhp)))}–
                  {php(Math.max(...gear.map((item) => item.dailyRatePhp)))} / day
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-6 md:col-span-6 md:order-2 rounded-3xl border border-shuu-900/15 bg-white/95 p-5 shadow-[0_1px_2px_rgba(11,15,12,0.05)] sm:p-7">
            <div className="flex items-baseline justify-between border-b border-shuu-900/12 pb-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-shuu-900">
                The whole shop
              </span>
              <span
                className="text-3xl font-black tracking-tight text-transparent sm:text-4xl tabular-nums"
                style={{ WebkitTextStroke: '1px rgba(15, 81, 50, 0.35)' }}
              >
                ALL / {String(gear.length).padStart(2, '0')}
              </span>
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl font-black tracking-[-0.03em] text-shuu-950 sm:text-5xl">
                Explore All {gear.length} Kits
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-ink/75 sm:text-lg">
                Every camera in the shop is bookable in the same live 30-day calendar —
                compare availability side by side before you commit.
              </p>
            </div>

            <ul className="divide-y divide-shuu-900/12 border-y border-shuu-900/12">
              {[
                `${gear.length} kits · point & shoot, 360, action, gimbal, instant`,
                'Two rate tiers on every kit — 2–5 days, then 6+',
                '₱1,000 refundable deposit across the fleet',
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm font-medium text-ink/85"
                >
                  <span>{line}</span>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-shuu-600/60" />
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onBrowseAllCatalog}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-shuu-900 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-bone transition-colors hover:bg-shuu-950"
              >
                <CalendarDays className="h-4 w-4" />
                <span>Browse Full Catalog &amp; Schedule</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-shuu-900/20 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-shuu-950 transition-colors hover:bg-bone"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Back to top</span>
              </button>
            </div>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
