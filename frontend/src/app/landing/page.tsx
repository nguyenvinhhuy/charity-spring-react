"use client"

import { Fragment } from "react"
import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, HandHeart, HeartHandshake, Layers, LayoutDashboard, ShieldCheck } from "lucide-react"
import { motion } from "motion/react"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Button } from "@/components/ui/button"
import { DotPattern } from "@/components/dot-pattern"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"
import { HomeProgramPillars } from "@/features/program/components/home-program-pillars"
import { HomeStats } from "./components/home-stats"
import { HomeHeroVisual } from "./components/home-hero-visual"
import { HomeHowItWorks } from "./components/home-how-it-works"
import { HomeFeaturedCampaigns } from "./components/home-featured-campaigns"
import { HomeLatestNews } from "./components/home-latest-news"
import { HomePartners } from "./components/home-partners"

// The slogan is split at its comma so each phrase can be kept on one line.
const TAGLINE_PHRASE_SEPARATOR = ", "
const TAGLINE_COMMA = ","
// Joins the syllables of one Vietnamese word in the hero subtitle string, so a line never splits a word in two.
const SYLLABLE_JOINER = "_"
// Non-breaking space that replaces SYLLABLE_JOINER when the subtitle is rendered.
const NO_BREAK_SPACE = "\u00A0"

/** Renders the public home page: hero with the live campaign, totals band, campaigns, programs, steps and news. */
export default function LandingPage() {
  const { t } = useTranslation()
  const member = useAuthStore((s) => s.member)
  const isStaff = member?.role === "ADMIN" || member?.role === "CONTRIBUTOR"

  return (
    <PublicLayout fullBleed>
      {/* A lotus-green wash fades into the page so the hero has colour, with the dots tinted to match. */}
      <section
        className={cn(
          "from-primary/[0.07] via-primary/[0.03] relative overflow-hidden bg-gradient-to-b to-transparent",
          "pt-12 pb-16 sm:pt-20 sm:pb-20",
        )}
      >
        <div className="absolute inset-0">
          <DotPattern
            className={cn(
              "bg-[radial-gradient(oklch(0.55_0.14_152/0.22)_1px,transparent_1px)] opacity-100",
              "dark:bg-[radial-gradient(oklch(0.7_0.16_152/0.2)_1px,transparent_1px)]",
            )}
            size="md"
            fadeStyle="ellipse"
          />
        </div>

        <motion.div
          className={cn(
            "relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4",
            "lg:grid-cols-2 lg:gap-10 lg:px-6",
          )}
          initial="hidden"
          animate="show"
          variants={staggerChildren}
        >
          <div className="text-center lg:text-left">
            {/* Shrinks to the slogan's width on desktop so the club name centres over the slogan, not the column. */}
            <div className="lg:w-fit">
              {/* The club's full official name, set large enough to read as who is speaking before the slogan. */}
              <motion.p
                variants={fadeInUp}
                className={cn("mb-5 flex items-center justify-center gap-3 text-base font-semibold", "sm:text-lg")}
              >
                <span
                  className={cn(
                    "bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center",
                    "rounded-full",
                  )}
                >
                  <HeartHandshake className="size-4.5" />
                </span>
                {t("auth.orgName")}
              </motion.p>

              <motion.h1
                variants={fadeInUp}
                className={cn(
                  "from-primary to-primary/70 mb-6 bg-gradient-to-r bg-clip-text pb-1 text-transparent",
                  "text-[2rem] leading-[1.15] font-bold tracking-tight text-balance",
                  "sm:text-6xl lg:text-[2.5rem] xl:text-5xl",
                )}
              >
                {/* Each comma phrase stays whole, so the slogan never breaks mid-phrase on phones. */}
                {t("auth.tagline")
                  .split(TAGLINE_PHRASE_SEPARATOR)
                  .map((phrase, index, phrases) => (
                    <Fragment key={phrase}>
                      {/* On desktop each phrase gets its own line, so the wrapper can shrink to the longest one. */}
                      <span className="inline-block lg:block">
                        {phrase}
                        {index < phrases.length - 1 && TAGLINE_COMMA}
                      </span>
                      {index < phrases.length - 1 && " "}
                    </Fragment>
                  ))}
              </motion.h1>
            </div>

            <motion.p
              variants={fadeInUp}
              className={cn(
                "text-muted-foreground mx-auto mb-10 max-w-xl text-lg text-balance",
                "sm:text-xl lg:mx-0 lg:max-w-[34rem] lg:text-base",
              )}
            >
              {t("home.heroSubtitle").split(SYLLABLE_JOINER).join(NO_BREAK_SPACE)}
            </motion.p>

            <motion.div
              variants={fadeInUp}
              className="flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start"
            >
              <Button size="lg" className="text-base" asChild>
                <Link to="/campaigns">
                  <HeartHandshake />
                  {t("home.heroCtaCampaigns")}
                </Link>
              </Button>
              {/* Secondary action: a light brand-green tint, quieter than the solid primary button. */}
              <Button
                variant="secondary"
                size="lg"
                className="bg-primary/10 text-primary hover:bg-primary/15 text-base shadow-none"
                asChild
              >
                <a href="#programs">
                  <Layers />
                  {t("home.heroCtaPrograms")}
                </a>
              </Button>
            </motion.div>
          </div>

          <HomeHeroVisual />
        </motion.div>
      </section>

      <HomeStats />
      <HomeFeaturedCampaigns />
      <HomeProgramPillars tone="muted" />
      <HomeHowItWorks />
      <HomeLatestNews tone="muted" />
      <HomePartners />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-16 lg:px-6">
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
