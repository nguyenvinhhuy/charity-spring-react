"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"
import { useTranslation } from "react-i18next"
import { Newspaper, Search } from "lucide-react"
import { PublicLayout } from "@/components/layouts/public-layout"
import { listPosts } from "@/api/posts"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { localized } from "@/app/campaigns/components/campaign-constants"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { PostCard } from "@/features/post/components/post-card"

const PAGE_SIZE = 50
const SKELETON_COUNT = 6
const REST_TWO_COLUMN_COUNT = 4

/**
 * Renders a pill-shaped toggle chip used by the tag filter row.
 *
 * @param selected whether the chip is the active choice
 * @param onClick invoked when the chip is pressed
 * @param children the chip label
 */
function TagChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-9 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-sm font-medium transition-colors",
        selected ? "bg-primary text-primary-foreground border-transparent" : "bg-background hover:bg-muted",
      )}
    >
      {children}
    </button>
  )
}

/** Renders the public news list: tag chips and title search over the published posts, newest post featured. */
export default function NewsPage() {
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tag = params.get("tag")
  const search = params.get("q") ?? ""
  const debouncedSearch = useDebouncedValue(search)

  const { data, isLoading } = useQuery({
    queryKey: ["posts", "public"],
    queryFn: () => listPosts({ published: true, size: PAGE_SIZE }),
  })
  const posts = useMemo(() => data?.content ?? [], [data])

  // Tags ordered by how many posts use them, most used first.
  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const post of posts) for (const name of post.tags) counts.set(name, (counts.get(name) ?? 0) + 1)
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
  }, [posts])

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase()
    return posts.filter((post) => {
      if (tag && !post.tags.includes(tag)) return false
      if (!query) return true
      return localized(i18n.language, post.title, post.titleEn).toLowerCase().includes(query)
    })
  }, [posts, tag, debouncedSearch, i18n.language])

  const hasFilters = tag !== null || search !== ""
  // The newest post is only singled out on the unfiltered list; a filtered list is a plain grid.
  const featured = !hasFilters && filtered.length > 1 ? filtered[0] : null
  const rest = featured ? filtered.slice(1) : filtered

  /**
   * Updates one query parameter in the URL, removing it when the value is empty.
   *
   * @param key the query parameter name
   * @param value the new value, or null to remove it
   */
  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  return (
    <PublicLayout title={t("news.title")} description={t("news.description")}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {tags.length > 0 && (
            <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-1 sm:px-0">
              <TagChip selected={tag === null} onClick={() => update("tag", null)}>
                {t("news.filterAll")}
              </TagChip>
              {tags.map((name) => (
                <TagChip key={name} selected={tag === name} onClick={() => update("tag", tag === name ? null : name)}>
                  {name}
                </TagChip>
              ))}
            </div>
          )}
          <div className="relative w-full sm:ml-auto sm:w-64 sm:shrink-0">
            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => update("q", e.target.value)}
              placeholder={t("news.searchPlaceholder")}
              aria-label={t("news.searchPlaceholder")}
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <Skeleton key={i} className="h-72 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-4 py-14 text-center">
            <span className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full">
              <Newspaper className="size-7" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">{hasFilters ? t("news.emptyFilteredTitle") : t("news.empty")}</h2>
              {hasFilters && <p className="text-muted-foreground max-w-md text-sm">{t("news.emptyFilteredHint")}</p>}
            </div>
            {hasFilters && (
              <Button variant="outline" onClick={() => setParams({}, { replace: true })}>
                {t("news.clearFilters")}
              </Button>
            )}
          </div>
        ) : (
          <>
            {featured && <PostCard post={featured} featured />}
            {rest.length > 0 && (
              <div
                className={cn(
                  "grid grid-cols-1 gap-6 sm:grid-cols-2",
                  // Four cards in a 3-column grid would leave one alone in the last row.
                  rest.length !== REST_TWO_COLUMN_COUNT && "lg:grid-cols-3",
                )}
              >
                {rest.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  )
}
