import logoUrl from "@/assets/images/logo.png"
import { EMBLEM_OFFSET_RATIO } from "@/components/logo"
import { cn } from "@/lib/utils"
import { QR_LOGO_RATIO } from "@/shared/lib/qr-logo"

/**
 * Renders a VietQR image with the club logo laid over the code's center, replacing the VietQR mark.
 *
 * @param src the QR image URL
 * @param className extra classes for the wrapper
 */
export function QrWithLogo({ src, className }: { src: string; className?: string }) {
  return (
    <div className={cn("relative mx-auto w-full max-w-xs", className)}>
      <img src={src} alt="VietQR" className="w-full rounded-lg" />
      <span
        className="absolute top-1/2 left-1/2 flex aspect-square -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white"
        style={{ width: `${QR_LOGO_RATIO * 100}%` }}
      >
        <img
          src={logoUrl}
          alt=""
          className="size-[80%] object-contain"
          style={{ transform: `translateX(${EMBLEM_OFFSET_RATIO * 100}%)` }}
        />
      </span>
    </div>
  )
}
