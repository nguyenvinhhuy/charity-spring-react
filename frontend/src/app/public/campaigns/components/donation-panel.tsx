"use client"

import { Download, ExternalLink } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { campaignQrUrl } from "@/api/campaigns"
import { Button } from "@/components/ui/button"
import { CopyButton } from "@/shared/components/copy-button"
import { MoneyInput } from "@/shared/components/money-input"
import type { CampaignDetail } from "@/types/campaign"

const QR_EXPORT_PX = 800

/**
 * Downloads the QR image as a PNG so it can be opened from a banking app's gallery picker.
 *
 * @param url the QR image URL
 * @param filename the saved file name
 */
async function saveQrAsPng(url: string, filename: string) {
  const blob = await (await fetch(url)).blob()
  const objectUrl = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = objectUrl
    await img.decode()
    const canvas = document.createElement("canvas")
    canvas.width = QR_EXPORT_PX
    canvas.height = QR_EXPORT_PX
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("no canvas")
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, QR_EXPORT_PX, QR_EXPORT_PX)
    ctx.drawImage(img, 0, 0, QR_EXPORT_PX, QR_EXPORT_PX)
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
    if (!png) throw new Error("no png")
    const link = document.createElement("a")
    link.href = URL.createObjectURL(png)
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

interface DonationPanelProps {
  campaign: CampaignDetail
  amount: number | null
  onAmountChange: (amount: number | null) => void
}

/**
 * Renders the donation form: amount, VietQR with a save button, and the bank details with copy buttons.
 *
 * @param campaign the campaign being donated to
 * @param amount the amount the donor typed, if any
 * @param onAmountChange invoked when the donor edits the amount
 */
export function DonationPanel({ campaign, amount, onAmountChange }: DonationPanelProps) {
  const { t } = useTranslation()
  const qrUrl = campaignQrUrl(campaign.slug, amount ?? undefined)

  /** Saves the current QR as a PNG and reports a failure. */
  async function handleSave() {
    try {
      await saveQrAsPng(qrUrl, `qr-${campaign.slug}.png`)
    } catch {
      toast.error(t("campaignsPublic.saveQrFailed"))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium">{t("campaignsPublic.donationAmount")}</label>
        <MoneyInput
          value={amount}
          onValueChange={onAmountChange}
          placeholder={t("campaignsPublic.donationAmountPlaceholder")}
        />
      </div>

      <img src={qrUrl} alt="VietQR" className="mx-auto w-full max-w-56 rounded-md border" />
      <Button type="button" variant="outline" className="w-full" onClick={handleSave}>
        <Download />
        {t("campaignsPublic.saveQr")}
      </Button>
      <p className="text-muted-foreground -mt-2 text-center text-xs">{t("campaignsPublic.saveQrHint")}</p>

      <div className="flex flex-col gap-1 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground shrink-0">{t("campaignsPublic.bankAccountNo")}</span>
          <span className="flex min-w-0 items-center gap-1">
            <span className="min-w-0 text-right font-medium break-all">{campaign.bankAccountNo}</span>
            <CopyButton text={campaign.bankAccountNo} label={t("campaignsPublic.bankAccountNo")} />
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground shrink-0">{t("campaignsPublic.bankAccountName")}</span>
          <span className="min-w-0 text-right font-medium break-words">{campaign.bankAccountName}</span>
        </div>
        {campaign.qrDescription && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground shrink-0">{t("campaignsPublic.transferNote")}</span>
            <span className="flex min-w-0 items-center gap-1">
              <span className="min-w-0 text-right font-medium break-words">{campaign.qrDescription}</span>
              <CopyButton text={campaign.qrDescription} label={t("campaignsPublic.transferNote")} />
            </span>
          </div>
        )}
      </div>

      {campaign.thienNguyenUrl && (
        <Button asChild variant="outline" className="w-full">
          <a href={campaign.thienNguyenUrl} target="_blank" rel="noreferrer">
            <ExternalLink />
            {t("campaignsPublic.viewOnThienNguyen")}
          </a>
        </Button>
      )}
    </div>
  )
}
