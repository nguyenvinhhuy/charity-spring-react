"use client"

import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "motion/react"
import { listPartners } from "@/api/partners"
import type { Partner } from "@/types/partner"
import { fadeInUp, revealOnce } from "@/lib/motion"
import { SectionHeader } from "@/shared/components/section-header"
import { PageSection, type PageSectionTone } from "@/shared/components/page-section"

/**
 * Renders one partner as a card with a round logo and name, linking to its website when set.
 *
 * @param partner the partner to show
 */
function PartnerLogo({ partner }: { partner: Partner }) {
  const content = (
    <div className="flex shrink-0 items-center gap-3 rounded-xl p-4 transition-all hover:z-10 hover:scale-105 hover:bg-card hover:shadow-[0_0_18px_rgba(0,0,0,0.15)]">
      <div className="bg-muted flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full">
        <img src={partner.logoUrl} alt="" className="size-full object-contain" />
      </div>
      <span className="text-foreground text-sm font-medium whitespace-nowrap">{partner.name}</span>
    </div>
  )
  if (!partner.websiteUrl) return content
  return (
    <a href={partner.websiteUrl} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  )
}

/**
 * Renders the home page's "co-organizing units" logo strip, fetched from the public partners endpoint.
 *
 * @param tone whether the section sits on the page background or on a muted band
 */
export function HomePartners({ tone = "plain" }: { tone?: PageSectionTone }) {
  const { t } = useTranslation()
  const [partners, setPartners] = useState<Partner[]>([])

  useEffect(() => {
    let active = true
    listPartners()
      .then((result) => {
        if (active) setPartners(result)
      })
      .catch(() => {
        // Non-critical decorative section: fail silently.
      })
    return () => {
      active = false
    }
  }, [])

  if (partners.length === 0) return null

  return (
    // The closing CTA right below brings its own top spacing, so this strip drops its bottom padding.
    <PageSection tone={tone} className="pb-0 sm:pb-0">
      <SectionHeader title={t("home.partnersTitle")} align="center" />

      <motion.div
        className="partners-fade-mask overflow-hidden"
        initial="hidden"
        whileInView="show"
        viewport={revealOnce}
        variants={fadeInUp}
      >
        <div className="animate-partners-scroll flex w-max gap-6 py-4">
          {[...partners, ...partners].map((partner, index) => (
            <PartnerLogo key={`${partner.id}-${index}`} partner={partner} />
          ))}
        </div>
      </motion.div>
    </PageSection>
  )
}
