"use client"

import { useTranslation } from "react-i18next"
import { QrCode, Search, TrendingUp } from "lucide-react"
import { motion } from "motion/react"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { SectionHeader } from "@/shared/components/section-header"
import { PageSection, type PageSectionTone } from "@/shared/components/page-section"
import { HomeTransparency } from "./home-transparency"

const STEPS = [
  { icon: Search, titleKey: "home.step1Title", descKey: "home.step1Desc" },
  { icon: QrCode, titleKey: "home.step2Title", descKey: "home.step2Desc" },
  { icon: TrendingUp, titleKey: "home.step3Title", descKey: "home.step3Desc" },
] as const

// Dashed line joining one step's icon circle to the next on wide screens; hidden after the last step.
const CONNECTOR_CLASSES =
  "sm:after:absolute sm:after:top-7 sm:after:left-[calc(50%+2.25rem)] sm:after:w-[calc(100%-2.5rem)] sm:after:border-t-2 sm:after:border-dashed sm:after:border-primary/30 sm:last:after:hidden"

/**
 * Renders the 3-step donation flow as numbered icon circles joined by a dashed line, followed by the proof panel.
 *
 * @param tone whether the section sits on the page background or on a muted band
 */
export function HomeHowItWorks({ tone = "plain" }: { tone?: PageSectionTone }) {
  const { t } = useTranslation()

  return (
    <PageSection tone={tone}>
      <SectionHeader title={t("home.howItWorksTitle")} subtitle={t("home.howItWorksSubtitle")} align="center" />

      <motion.ol
        className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-8"
        initial="hidden"
        whileInView="show"
        viewport={revealOnce}
        variants={staggerChildren}
      >
        {STEPS.map((step, index) => (
          <motion.li
            key={step.titleKey}
            variants={fadeInUp}
            className={`relative flex flex-col items-center text-center ${CONNECTOR_CLASSES}`}
          >
            <div className="bg-primary text-primary-foreground relative mb-4 flex size-14 items-center justify-center rounded-full shadow-sm">
              <step.icon className="size-6" />
              <span className="bg-background text-primary border-primary absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 text-xs font-bold">
                {index + 1}
              </span>
            </div>
            <h3 className="text-lg font-semibold">{t(step.titleKey)}</h3>
            <p className="text-muted-foreground mt-1 max-w-xs text-sm">{t(step.descKey)}</p>
          </motion.li>
        ))}
      </motion.ol>

      <HomeTransparency />
    </PageSection>
  )
}
