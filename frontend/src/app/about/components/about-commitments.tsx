"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, FileText, QrCode, UsersRound, type LucideIcon } from "lucide-react"
import { motion } from "motion/react"
import { Card, CardContent } from "@/components/ui/card"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { SectionHeader } from "@/shared/components/section-header"

interface Commitment {
  key: string
  icon: LucideIcon
  to: string
}

// Each commitment is something a visitor can verify on the linked page.
const COMMITMENTS: Commitment[] = [
  { key: "statements", icon: FileText, to: "/statements" },
  { key: "direct", icon: QrCode, to: "/campaigns" },
  { key: "recipients", icon: UsersRound, to: "/programs" },
]

/** Renders the About page's three transparency commitments, each linking to the page where it can be checked. */
export function AboutCommitments() {
  const { t } = useTranslation()

  return (
    <section className="mx-auto max-w-5xl py-12">
      <SectionHeader
        align="center"
        title={t("aboutPublic.commitmentsTitle")}
        subtitle={t("aboutPublic.commitmentsSubtitle")}
      />
      <motion.div
        className="grid grid-cols-1 gap-6 md:grid-cols-3"
        initial="hidden"
        whileInView="show"
        viewport={revealOnce}
        variants={staggerChildren}
      >
        {COMMITMENTS.map(({ key, icon: Icon, to }) => (
          <motion.div key={key} variants={fadeInUp}>
            <Link to={to} className="group block h-full">
              <Card className="h-full transition-all hover:-translate-y-1 hover:shadow-lg">
                <CardContent className="flex h-full flex-col gap-3">
                  <span className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="text-lg font-semibold">{t(`aboutPublic.commitments.${key}.title`)}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {t(`aboutPublic.commitments.${key}.body`)}
                  </p>
                  <span className="text-primary mt-auto flex items-center gap-1 pt-2 text-sm font-medium">
                    {t(`aboutPublic.commitments.${key}.link`)}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}
