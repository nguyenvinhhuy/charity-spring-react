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
import { formatDate } from "@/shared/lib/date-format"
import { PageSection, type PageSectionTone } from "@/shared/components/page-section"
import { PondPattern } from "@/shared/components/pond-pattern"
import { cn } from "@/lib/utils"

const LATEST_COUNT = 3

interface PostThumbnailProps {
  post: PostSummary
  className?: string
  iconClassName?: string
}

/**
 * Renders a post's cover image, or the lotus-pond motif with a newspaper icon when it has none.
 *
 * @param post the post whose cover is shown
 * @param className size and shape classes for the frame
 * @param iconClassName size classes for the fallback icon
 */
function PostThumbnail({ post, className, iconClassName = "size-8" }: PostThumbnailProps) {
  return (
    <div className={cn("bg-secondary relative overflow-hidden", className)}>
      {post.thumbnailUrl ? (
        <img
          src={post.thumbnailUrl}
          alt=""
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <>
          <PondPattern className="text-primary" />
          <div className="relative flex h-full w-full items-center justify-center">
            <Newspaper className={cn("text-primary/60", iconClassName)} />
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Renders the 3 newest posts on the home page: the latest as a large card, the others as a list beside it.
 *
 * @param tone whether the section sits on the page background or on a muted band
 */
export function HomeLatestNews({ tone = "plain" }: { tone?: PageSectionTone }) {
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
  const [lead, ...rest] = posts

  return (
    <PageSection tone={tone}>
      <div>
        <SectionHeader
          title={t("home.latestNewsTitle")}
          subtitle={t("home.latestNewsSubtitle")}
          action={{ to: "/news", label: t("home.viewAll") }}
        />
        <motion.div
          className={cn("grid grid-cols-1 gap-8", rest.length > 0 && "lg:grid-cols-2 lg:gap-10")}
          initial="hidden"
          whileInView="show"
          viewport={revealOnce}
          variants={staggerChildren}
        >
          <motion.div variants={fadeInUp}>
            <Link to={`/news/${lead.slug}`} className="group flex flex-col gap-4">
              <PostThumbnail post={lead} className="aspect-[16/9] w-full rounded-2xl" iconClassName="size-12" />
              <div className="flex flex-col gap-2">
                <p className="text-muted-foreground text-sm">{formatDate(lead.publishedAt ?? lead.createdAt)}</p>
                <h3 className="group-hover:text-primary line-clamp-2 text-xl font-bold tracking-tight transition-colors sm:text-2xl">
                  {localized(i18n.language, lead.title, lead.titleEn)}
                </h3>
                {lead.summary && (
                  <p className="text-muted-foreground line-clamp-3">
                    {localized(i18n.language, lead.summary, lead.summaryEn)}
                  </p>
                )}
              </div>
            </Link>
          </motion.div>

          {rest.length > 0 && (
            <div className="divide-border/70 flex flex-col divide-y">
              {rest.map((post) => (
                <motion.div key={post.id} variants={fadeInUp} className="py-6 first:pt-0 last:pb-0">
                  <Link to={`/news/${post.slug}`} className="group flex items-center gap-5">
                    <PostThumbnail post={post} className="h-20 w-28 shrink-0 rounded-lg sm:h-24 sm:w-36" />
                    <div className="flex flex-1 flex-col gap-1">
                      <p className="text-muted-foreground text-xs">{formatDate(post.publishedAt ?? post.createdAt)}</p>
                      <h3 className="group-hover:text-primary line-clamp-2 font-semibold transition-colors">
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
            </div>
          )}
        </motion.div>
      </div>
    </PageSection>
  )
}
