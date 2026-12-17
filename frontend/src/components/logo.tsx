import logoUrl from "@/assets/images/logo.png"

// The emblem sits 2% left of centre in logo.png (transparent margin 298px left, 499px right of 5000), so nudge it.
export const EMBLEM_OFFSET_RATIO = 0.02

interface LogoProps {
  size?: number
  className?: string
}

/**
 * Renders the club's official logo image (Câu lạc bộ Thiện Nguyện Hương Sen emblem).
 *
 * @param size pixel width and height of the rendered image
 * @param className optional CSS classes applied to the image element
 */
export function Logo({ size = 28, className }: LogoProps) {
  return (
    <img
      src={logoUrl}
      width={size}
      height={size}
      alt="Câu lạc bộ Thiện Nguyện Hương Sen"
      className={className}
      style={{ objectFit: "contain", transform: `translateX(${EMBLEM_OFFSET_RATIO * 100}%)` }}
    />
  )
}
