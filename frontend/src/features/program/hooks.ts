import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { listPrograms } from "@/features/program/api"
import type { ProgramSummary } from "@/features/program/types"
import { isLastPage, type Page } from "@/types/common"

/** Loads the active programs once and shares the cached result between the home and programs pages. */
export function useProgramsQuery() {
  return useQuery<ProgramSummary[]>({ queryKey: ["programs", "public"], queryFn: () => listPrograms() })
}

// What an accumulating "load more" list exposes to its view.
export interface AccumulatedPages<T> {
  items: T[]
  total: number
  isLoading: boolean
  hasMore: boolean
  isLoadingMore: boolean
  loadMore: () => void
}

/**
 * Loads a paged list page by page and accumulates the rows, for lists with a "load more" button.
 *
 * @param queryKey the cache key of the list
 * @param fetchPage fetches the page with the given 0-based number
 * @param enabled whether the query may run yet
 */
export function useAccumulatedPages<T>(
  queryKey: readonly unknown[],
  fetchPage: (page: number) => Promise<Page<T>>,
  enabled = true,
): AccumulatedPages<T> {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (isLastPage(last.page) ? undefined : last.page.number + 1),
    enabled,
  })
  const pages = query.data?.pages ?? []
  return {
    items: pages.flatMap((p) => p.content),
    total: pages[0]?.page.totalElements ?? 0,
    isLoading: query.isLoading,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  }
}
