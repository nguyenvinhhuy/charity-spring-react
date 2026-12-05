"use client"

import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"
import { Newspaper } from "lucide-react"
import { motion } from "motion/react"
import { listPosts } from "@/api/posts"
import type { PostSummary } from "@/types/post"
import { fadeInUp, revealOnce, staggerChildren } from "@/lib/motion"
import { SectionHeader } from "@/shared/components/section-header"
import { localized } from "@/app/campaigns/components/campaign-constants"

const LATEST_COUNT = 3

/**
 * Formats an ISO date string as a short localized date.
 *
 * @param iso the ISO timestamp
 */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("vi-VN")
}

/** Renders up to 3 published posts as a preview grid on the home page, linking to the public news list/detail. */
export function HomeLatestNews() {
  const { t, i18n } = useTranslation()
  const [posts, setPosts] = useState<PostSummary[]>([])

  useEffect(() => {
    let active = true
    listPosts({ published: true, size: LATEST_COUNT })
      .then((result) => {
        if (active) setPosts(result.content)
      })
      .catch(() => {
        // Non-critical decorative section: fail silently.
      })
    return () => {
      active = false
    }
  }, [])

  if (posts.length === 0) return null

  return (
    <section className="py-12 sm:py-16">
      <div>
        <SectionHeader title={t("home.latestNewsTitle")} action={{ to: "/news", label: t("home.viewAll") }} />
        <motion.div
          className="divide-border/70 flex flex-col divide-y"
          initial="hidden"
          whileInView="show"
          viewport={revealOnce}
          variants={staggerChildren}
        >
          {posts.map((post) => (
            <motion.div key={post.id} variants={fadeInUp} className="py-6 first:pt-0 last:pb-0">
              <Link to={`/news/${post.slug}`} className="group flex items-center gap-5">
                <div className="bg-muted h-20 w-28 shrink-0 overflow-hidden rounded-lg sm:h-24 sm:w-36">
                  {post.thumbnailUrl ? (
                    <img
                      src={post.thumbnailUrl}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="from-primary/15 via-primary/5 to-secondary/40 flex h-full w-full items-center justify-center bg-gradient-to-br">
                      <Newspaper className="text-primary/40 size-8" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1">
                  <p className="text-muted-foreground text-xs">{formatDate(post.publishedAt ?? post.createdAt)}</p>
                  <h3 className="group-hover:text-primary line-clamp-1 font-semibold transition-colors">
                    {localized(i18n.language, post.title, post.titleEn)}
                  </h3>
                  {post.summary && (
                    <p className="text-muted-foreground line-clamp-2 text-sm">
                      {localized(i18n.language, post.summary, post.summaryEn)}
                    </p>
                  )}
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
