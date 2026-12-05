"use client"

import { useTranslation } from "react-i18next"
import { PublicLayout } from "@/components/layouts/public-layout"
import { AboutCommitments } from "./components/about-commitments"
import { AboutCta } from "./components/about-cta"
import { AboutMission } from "./components/about-mission"
import { AboutPrograms } from "./components/about-programs"
import { AboutStory } from "./components/about-story"
import { AboutTeam } from "./components/about-team"

/** Renders the public About page: mission, transparency commitments, story timeline, programs, team and closing CTA. */
export default function AboutPage() {
  const { t } = useTranslation()

  return (
    <PublicLayout title={t("aboutPublic.title")} description={t("aboutPublic.description")}>
      <AboutMission />
      <AboutCommitments />
      <AboutStory />
      <AboutPrograms />
      <AboutTeam />
      <AboutCta />
    </PublicLayout>
  )
}
