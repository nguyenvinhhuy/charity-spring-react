"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, HandHeart, HeartHandshake, Layers, LayoutDashboard, ShieldCheck } from "lucide-react"
import { motion } from "motion/react"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DotPattern } from "@/components/dot-pattern"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { useAuthStore } from "@/store/authStore"
import { HomeProgramPillars } from "@/features/program/components/home-program-pillars"
import { HomeStats } from "./components/home-stats"
import { HomeHowItWorks } from "./components/home-how-it-works"
import { HomeFeaturedCampaigns } from "./components/home-featured-campaigns"
import { HomeLatestNews } from "./components/home-latest-news"
import { HomePartners } from "./components/home-partners"

/** Renders the public home page: hero with totals, featured campaigns, programs, steps, news and a closing CTA. */
export default function LandingPage() {
  const { t } = useTranslation()
  const member = useAuthStore((s) => s.member)
  const isStaff = member?.role === "ADMIN" || member?.role === "CONTRIBUTOR"

  return (
    <PublicLayout>
      <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 sm:pb-20">
        <div className="absolute inset-0">
          <DotPattern className="opacity-100" size="md" fadeStyle="ellipse" />
        </div>

        <motion.div
          className="relative mx-auto max-w-4xl text-center"
          initial="hidden"
          animate="show"
          variants={staggerChildren}
        >
          <motion.div variants={fadeInUp} className="mb-6 flex justify-center">
            <Badge variant="outline" className="bg-background px-3 py-1.5">
              <HeartHandshake className="mr-2 size-3.5" />
              {t("auth.orgName")}
            </Badge>
          </motion.div>

          <motion.h1
            variants={fadeInUp}
            className="from-primary to-primary/70 mb-6 bg-gradient-to-r bg-clip-text pb-1 text-4xl leading-[1.15] font-bold tracking-tight text-transparent sm:text-6xl"
          >
            {t("auth.tagline")}
          </motion.h1>

          <motion.p variants={fadeInUp} className="text-muted-foreground mx-auto mb-10 max-w-2xl text-lg sm:text-xl">
            {t("home.heroSubtitle")}
          </motion.p>

          <motion.div variants={fadeInUp} className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" className="text-base" asChild>
              <Link to="/campaigns">
                <HeartHandshake />
                {t("home.heroCtaCampaigns")}
              </Link>
            </Button>
            <Button variant="outline" size="lg" className="bg-background text-base" asChild>
              <a href="#programs">
                <Layers />
                {t("home.heroCtaPrograms")}
              </a>
            </Button>
          </motion.div>

          <HomeStats />
        </motion.div>
      </section>

      <HomeFeaturedCampaigns />
      <HomeProgramPillars />
      <HomeHowItWorks />
      <HomeLatestNews />
      <HomePartners />

      <section className="py-16 sm:py-20">
        <motion.div
          className="bg-primary text-primary-foreground relative overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-20"
          initial="hidden"
          whileInView="show"
          viewport={revealOnce}
          variants={staggerChildren}
        >
          <motion.h2
            variants={fadeInUp}
            className="mx-auto mb-4 max-w-4xl text-3xl font-bold tracking-tight sm:text-5xl"
          >
            {member ? t("home.ctaMemberTitle", { name: member.fullName }) : t("home.ctaTitle")}
          </motion.h2>
          <motion.p variants={fadeInUp} className="text-primary-foreground/80 mx-auto mb-8 max-w-2xl lg:text-lg">
            {!member ? t("home.ctaSubtitle") : isStaff ? t("home.ctaStaffSubtitle") : t("home.ctaMemberSubtitle")}
          </motion.p>

          <motion.div variants={fadeInUp} className="flex flex-col items-center gap-3">
            {/* One primary action, matched to who is looking: guests join, members give, staff manage. */}
            <Button
              size="lg"
              className="bg-background text-primary hover:bg-background/90 px-8 py-6 text-lg font-semibold"
              asChild
            >
              {!member ? (
                <Link to="/auth/sign-up">
                  {t("home.ctaButton")}
                  <ArrowRight />
                </Link>
              ) : isStaff ? (
                <Link to="/dashboard">
                  <LayoutDashboard />
                  {t("home.ctaStaffButton")}
                </Link>
              ) : (
                <Link to="/campaigns">
                  {t("home.ctaMemberButton")}
                  <ArrowRight />
                </Link>
              )}
            </Button>
            {!member && (
              <p className="text-primary-foreground/80 text-sm">
                {t("home.ctaHaveAccount")}{" "}
                <Link to="/auth/sign-in" className="text-primary-foreground font-semibold underline underline-offset-4">
                  {t("auth.login")}
                </Link>
              </p>
            )}
          </motion.div>

          <motion.div
            variants={fadeInUp}
            className="text-primary-foreground/80 mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-4" />
              {t("home.trustTransparent")}
            </span>
            <span className="flex items-center gap-2">
              <HandHeart className="size-4" />
              {t("home.trustCommunity")}
            </span>
          </motion.div>
        </motion.div>
      </section>
    </PublicLayout>
  )
}
