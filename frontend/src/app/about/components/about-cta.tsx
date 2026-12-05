"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, FileText, LayoutDashboard, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/store/authStore"

/** Renders the About page's closing call to action: statements and contact for everyone, join or go-on for members. */
export function AboutCta() {
  const { t } = useTranslation()
  const member = useAuthStore((s) => s.member)
  const isStaff = member?.role === "ADMIN" || member?.role === "CONTRIBUTOR"

  return (
    <section className="mx-auto max-w-4xl py-12">
      <div className="bg-muted/50 flex flex-col items-center gap-6 rounded-3xl border px-6 py-10 text-center">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("aboutPublic.ctaTitle")}</h2>
          <p className="text-muted-foreground mx-auto max-w-xl">{t("aboutPublic.ctaSubtitle")}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {!member ? (
            <Button size="lg" asChild>
              <Link to="/auth/sign-up">
                {t("home.ctaButton")}
                <ArrowRight />
              </Link>
            </Button>
          ) : isStaff ? (
            <Button size="lg" asChild>
              <Link to="/dashboard">
                <LayoutDashboard />
                {t("home.ctaStaffButton")}
              </Link>
            </Button>
          ) : (
            <Button size="lg" asChild>
              <Link to="/campaigns">
                {t("home.ctaMemberButton")}
                <ArrowRight />
              </Link>
            </Button>
          )}
          <Button size="lg" variant="outline" asChild>
            <Link to="/statements">
              <FileText />
              {t("aboutPublic.ctaStatements")}
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/contact">
              <Mail />
              {t("aboutPublic.ctaContact")}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
