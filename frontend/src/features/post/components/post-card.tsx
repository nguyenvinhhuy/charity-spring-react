"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { ArrowRight, Newspaper } from "lucide-react"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { PostSummary } from "@/types/post"
import { formatDate } from "@/shared/lib/date-format"

// Tags shown on a card before the rest are dropped, so the chip row never wraps the card.
const MAX_CARD_TAGS = 2

/**
 * Formats an ISO date string as a short date in the active language.
 *
 * @param iso the ISO 8601 date string
 * @param lang the active i18n language code
 */
function formatPostDate(iso: string, lang: string): string {
  return formatDate(iso, lang)
}

interface PostCardProps {
  post: PostSummary
  featured?: boolean
}

/**
 * Renders one news post as a card: thumbnail (or a primary-colored band) on top, or beside the text when featured.
 *
 * @param post the post to show
 * @param featured whether to lay the card out wide, with the thumbnail beside the text from the `sm` breakpoint
 */
export function PostCard({ post, featured = false }: PostCardProps) {
  const { t, i18n } = useTranslation()
  const summary = localized(i18n.language, post.summary ?? "", post.summaryEn)

  return (
    <Link to={`/news/${post.slug}`} className="group">
      <Card
        className={cn(
          "h-full gap-0 overflow-hidden py-0 transition-all hover:-translate-y-1 hover:shadow-lg",
          featured && "sm:flex-row",
        )}
      >
        {post.thumbnailUrl ? (
          <div className={cn("aspect-[3/2] w-full shrink-0 overflow-hidden", featured && "sm:w-1/2")}>
            <img
              src={post.thumbnailUrl}
              alt=""
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        ) : (
          <div
            className={cn(
              "bg-primary text-primary-foreground relative flex shrink-0 items-center overflow-hidden px-5",
              featured ? "h-20 sm:h-auto sm:w-56 sm:justify-center sm:px-0" : "h-20",
            )}
          >
            <Newspaper className={cn("relative size-9 opacity-90", featured && "sm:size-16")} strokeWidth={1.5} />
            <Newspaper
              className={cn("absolute -right-3 -bottom-5 size-24 opacity-15", featured && "sm:hidden")}
              strokeWidth={1}
              aria-hidden="true"
            />
          </div>
        )}
        <CardContent className={cn("flex flex-1 flex-col gap-3 p-4", featured && "sm:justify-center sm:gap-4 sm:p-8")}>
          <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
            {post.tags.slice(0, MAX_CARD_TAGS).map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
            <span>{formatPostDate(post.publishedAt ?? post.createdAt, i18n.language)}</span>
          </div>
          <h2
            className={cn(
              "group-hover:text-primary line-clamp-2 font-semibold transition-colors",
              featured && "sm:text-2xl sm:font-bold sm:tracking-tight",
            )}
          >
            {localized(i18n.language, post.title, post.titleEn)}
          </h2>
          {summary && (
            <p className={cn("text-muted-foreground line-clamp-2 text-sm", featured && "sm:line-clamp-3")}>{summary}</p>
          )}
          <span
            className={cn("text-primary flex items-center gap-1 text-sm font-medium", featured ? "mt-2" : "mt-auto")}
          >
            {t("news.readMore")}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </CardContent>
      </Card>
    </Link>
  )
}
