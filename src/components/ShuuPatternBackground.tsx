import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/** Light-green wordmark on a pure-white canvas. */
const PATTERN_COLOR = '#8FDFB5';

/** Pattern strength — a watermark, never noise. */
const PATTERN_OPACITY = 0.9;

/** Total rightward travel of the pattern across the whole page scroll. */
const HORIZONTAL_TRAVEL_PX = 680;

/**
 * Tile geometry. Every wordmark sits fully inside the tile with room on all four sides
 * (plus headroom for the italic slant), so a tile edge never slices a letter — the words
 * just continue as a staggered brick rhythm.
 */
const TILE_WIDTH = 430;
const TILE_HEIGHT = 168;
const FONT_SIZE = 60;
/** Extra ink around the glyph outline — Arial Black tops out at weight 900, so the
 *  stroke is what actually makes the mark read bolder. */
const FONT_STROKE_WIDTH = 2.4;
const COLUMN_ONE_CENTER = TILE_WIDTH / 4;
const COLUMN_TWO_CENTER = (TILE_WIDTH / 4) * 3;
const ROW_ONE_BASELINE = 74;
const ROW_TWO_BASELINE = 158;
const ROTATION_DEG = -12;

const wordmark = (x: number, y: number): string =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black, Helvetica Neue, Helvetica, Arial, sans-serif" font-size="${FONT_SIZE}" font-weight="900" font-style="italic" letter-spacing="-0.03em" fill="${PATTERN_COLOR}" stroke="${PATTERN_COLOR}" stroke-width="${FONT_STROKE_WIDTH}" stroke-linejoin="round">SHUU</text>`;

/** Two-row staggered tile as an inline data-URI: no network request, sharp on HiDPI. */
const tileSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_WIDTH}" height="${TILE_HEIGHT}" viewBox="0 0 ${TILE_WIDTH} ${TILE_HEIGHT}">${wordmark(
  COLUMN_ONE_CENTER,
  ROW_ONE_BASELINE,
)}${wordmark(COLUMN_TWO_CENTER, ROW_TWO_BASELINE)}</svg>`;

const PATTERN_TILE = `url("data:image/svg+xml,${encodeURIComponent(tileSvg)}")`;

/**
 * Fixed, seamless "SHUU" wordmark wallpaper for the customer homepage.
 *
 * Layering (order matters):
 *   outer  — `fixed inset-0` clip: pins the art to the viewport, never scrolls vertically
 *   middle — motion layer translating on X (true horizontal drift, driven by page scroll)
 *   inner  — rotated, oversized art layer carrying the repeating tile
 *
 * Rotation sits *inside* the translate layer so the drift stays horizontal instead of
 * following the tilted axis; the inner layer is oversized so the tilt can never expose
 * an uncovered corner.
 */
export function ShuuPatternBackground() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const x = useTransform(scrollYProgress, [0, 1], [0, HORIZONTAL_TRAVEL_PX]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-white"
    >
      <motion.div
        style={prefersReducedMotion ? undefined : { x }}
        className="absolute inset-0 transform-gpu will-change-transform"
      >
        <div
          className="absolute -inset-[35%]"
          style={{
            transform: `rotate(${ROTATION_DEG}deg)`,
            backgroundImage: PATTERN_TILE,
            backgroundSize: `${TILE_WIDTH}px ${TILE_HEIGHT}px`,
            backgroundRepeat: 'repeat',
            opacity: PATTERN_OPACITY,
          }}
        />
      </motion.div>
    </div>
  );
}
