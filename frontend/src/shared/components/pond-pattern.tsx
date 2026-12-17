import { cn } from "@/lib/utils"

// Lily pads as [centre x, centre y, radius, notch direction in degrees] on a 400×400 canvas.
const PADS = [
  [300, 300, 74, 35],
  [96, 318, 44, 205],
  [338, 128, 34, 125],
  [74, 104, 24, 300],
  [196, 196, 16, 250],
] as const

// Ripple radii drawn around the largest pad, like rings spreading on still water.
const RIPPLES = [100, 136, 176, 222, 272]

// Half the width of the notch cut into each pad, in degrees.
const NOTCH_HALF_DEGREES = 16

const DEGREES_TO_RADIANS = Math.PI / 180

/**
 * Builds the SVG path of a round lily pad with a wedge cut out towards the given direction.
 *
 * @param cx centre x
 * @param cy centre y
 * @param r radius
 * @param direction angle of the notch in degrees
 */
function padPath(cx: number, cy: number, r: number, direction: number): string {
  const start = (direction + NOTCH_HALF_DEGREES) * DEGREES_TO_RADIANS
  const end = (direction - NOTCH_HALF_DEGREES) * DEGREES_TO_RADIANS
  const x1 = cx + r * Math.cos(start)
  const y1 = cy + r * Math.sin(start)
  const x2 = cx + r * Math.cos(end)
  const y2 = cy + r * Math.sin(end)
  return `M${cx} ${cy}L${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 1 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z`
}

/**
 * Draws the club's lotus-pond motif (lily pads and ripples) in the current text colour, filling its parent.
 *
 * @param className extra classes, usually a text colour and opacity
 */
export function PondPattern({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
      aria-hidden="true"
    >
      {RIPPLES.map((r) => (
        <circle key={r} cx={300} cy={300} r={r} fill="none" stroke="currentColor" strokeOpacity={0.22} />
      ))}
      {PADS.map(([cx, cy, r, direction]) => (
        <path key={`${cx}-${cy}`} d={padPath(cx, cy, r, direction)} fill="currentColor" fillOpacity={0.2} />
      ))}
    </svg>
  )
}
