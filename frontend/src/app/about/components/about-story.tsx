"use client"

import { motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { fadeInUp, revealOnce } from "@/lib/motion"

const MILESTONES = [
  { year: "2018", titleKey: "aboutPublic.milestone1Title", descKey: "aboutPublic.milestone1Desc" },
  { year: "2020", titleKey: "aboutPublic.milestone2Title", descKey: "aboutPublic.milestone2Desc" },
  { year: "2022", titleKey: "aboutPublic.milestone3Title", descKey: "aboutPublic.milestone3Desc" },
  { year: "2026", titleKey: "aboutPublic.milestone4Title", descKey: "aboutPublic.milestone4Desc" },
] as const

/** Renders the About page's founding story and a vertical timeline of milestones (alternating sides from md up). */
export function AboutStory() {
  const { t } = useTranslation()

  return (
    <section className="mx-auto max-w-4xl py-12">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("aboutPublic.storyTitle")}</h2>
        <p className="text-muted-foreground mt-3">{t("aboutPublic.storyBody")}</p>
      </div>

      <ol className="relative">
        {/* The vertical axis: left edge on mobile, centered from md up. */}
        <span aria-hidden className="bg-border absolute top-2 bottom-2 left-5 w-px -translate-x-1/2 md:left-1/2" />

        {MILESTONES.map((milestone, index) => {
          const isLeft = index % 2 === 0
          const isLatest = index === MILESTONES.length - 1

          return (
            <motion.li
              key={milestone.year}
              className={cn(
                "relative pb-10 pl-14 last:pb-0 md:w-1/2 md:pl-0",
                isLeft ? "md:pr-12" : "md:ml-auto md:pl-12",
              )}
              initial="hidden"
              whileInView="show"
              viewport={revealOnce}
              variants={fadeInUp}
            >
              <span
                aria-hidden
                className={cn(
                  "border-background absolute top-5 left-5 size-4 -translate-x-1/2 rounded-full border-4",
                  isLatest ? "bg-primary ring-primary/30 ring-4" : "bg-primary/70",
                  isLeft ? "md:left-auto md:-right-2 md:translate-x-0" : "md:left-0 md:-translate-x-1/2",
                )}
              />
              <div
                className={cn(
                  "rounded-xl border p-5 shadow-xs",
                  isLatest ? "border-primary/40 bg-primary/5" : "bg-card",
                  isLeft && "md:text-right",
                )}
              >
                <span className="text-primary text-3xl font-bold tabular-nums">{milestone.year}</span>
                <h3 className="mt-1 font-semibold">{t(milestone.titleKey)}</h3>
                <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{t(milestone.descKey)}</p>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
