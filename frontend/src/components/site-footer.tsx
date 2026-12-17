import { useTranslation } from "react-i18next"

/** Renders the admin dashboard's global footer with attribution branding. */
export function SiteFooter() {
  const { t } = useTranslation()

  return (
    <footer className="border-t bg-background">
      <div className="px-4 py-6 lg:px-6">
        <p className="text-center text-sm text-muted-foreground">{t("footer.madeWith")}</p>
      </div>
    </footer>
  )
}
