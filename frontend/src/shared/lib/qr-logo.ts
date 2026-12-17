import logoUrl from "@/assets/images/logo.png"
import { EMBLEM_OFFSET_RATIO } from "@/components/logo"

// Share of the QR width covered by the club logo; wide enough to hide the VietQR mark in the code's center.
export const QR_LOGO_RATIO = 0.22
// White margin between the logo and the QR modules, as a share of the logo's diameter.
const LOGO_PADDING_RATIO = 0.1

/**
 * Draws the club logo on a white disc at the center of a square QR already painted on the canvas.
 *
 * @param ctx the canvas context holding the QR
 * @param size the canvas width and height in pixels
 */
export async function drawQrLogo(ctx: CanvasRenderingContext2D, size: number) {
  const logo = new Image()
  logo.src = logoUrl
  await logo.decode()
  const diameter = size * QR_LOGO_RATIO
  const center = size / 2
  ctx.fillStyle = "#fff"
  ctx.beginPath()
  ctx.arc(center, center, diameter / 2, 0, Math.PI * 2)
  ctx.fill()
  const inner = diameter * (1 - LOGO_PADDING_RATIO * 2)
  ctx.drawImage(logo, center - inner / 2 + inner * EMBLEM_OFFSET_RATIO, center - inner / 2, inner, inner)
}
