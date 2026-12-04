"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { SmilePlus } from "lucide-react"
import { getReactionSummary, removeReaction, setReaction, type ReactionTarget } from "@/api/reactions"
import { getErrorMessage } from "@/api/axios"
import { useAuthStore } from "@/store/authStore"
import type { ReactionSummary, ReactionType } from "@/types/reaction"
import { cn } from "@/lib/utils"
import { initialsOf, colorOf } from "@/lib/avatar"
import { useHoverPopover } from "@/shared/hooks/use-hover-popover"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const REACTION_EMOJI: Record<ReactionType, string> = {
  LIKE: "👍",
  LOVE: "❤️",
  CELEBRATE: "🎉",
  LAUGH: "😆",
  SURPRISED: "😮",
  SAD: "😢",
}

const REACTION_ORDER: ReactionType[] = ["LIKE", "LOVE", "CELEBRATE", "LAUGH", "SURPRISED", "SAD"]

// There is no WebSocket/SSE yet, so other viewers' reactions only surface through this periodic poll.
const POLL_INTERVAL_MS = 10_000

interface ReactionBarProps {
  target: ReactionTarget
  targetId: number
}

interface ReactionPillProps {
  type: ReactionType
  count: number
  names: string[]
  isMine: boolean
  disabled: boolean
  onToggle: () => void
}

/**
 * Renders one reaction pill whose emoji toggles the caller's reaction and whose count lists who reacted.
 *
 * @param type the reaction type this pill represents
 * @param count how many members reacted with this type
 * @param names the display names of those members
 * @param isMine whether the caller picked this type
 * @param disabled whether toggling is temporarily blocked (a pick is in flight)
 * @param onToggle callback invoked when the emoji is pressed
 */
function ReactionPill({ type, count, names, isMine, disabled, onToggle }: ReactionPillProps) {
  const { t } = useTranslation()
  const reactors = useHoverPopover()
  const label = t(`reactions.types.${type}`)

  return (
    <Popover open={reactors.open} onOpenChange={reactors.onOpenChange}>
      <PopoverAnchor asChild>
        <div
          {...reactors.hoverProps}
          className={cn(
            "flex items-center rounded-full border text-sm transition-colors",
            isMine ? "border-primary bg-primary/10" : "hover:bg-muted",
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                disabled={disabled}
                onClick={onToggle}
                aria-label={label}
                aria-pressed={isMine}
                className="flex min-h-8 cursor-pointer items-center rounded-l-full py-1 pr-1 pl-2.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {REACTION_EMOJI[type]}
              </button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
          <PopoverTrigger asChild>
            <button
              type="button"
              {...reactors.triggerProps}
              aria-label={t("reactions.viewReactors", { type: label, count })}
              className="text-muted-foreground flex min-h-8 min-w-6 cursor-pointer items-center justify-center rounded-r-full py-1 pr-2.5 pl-1 text-xs"
            >
              {count}
            </button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent
        className="w-56 p-0"
        align="start"
        onOpenAutoFocus={(event) => event.preventDefault()}
        {...reactors.hoverProps}
      >
        <div className="border-b px-3 py-2 text-sm font-medium">{label}</div>
        <div className="max-h-64 overflow-y-auto py-1">
          {names.map((name, index) => (
            <div key={`${name}-${index}`} className="hover:bg-muted flex items-center gap-2 px-3 py-2">
              <Avatar className="size-7">
                <AvatarFallback className={colorOf(name)}>{initialsOf(name)}</AvatarFallback>
              </Avatar>
              <span className="truncate text-sm">{name}</span>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/**
 * Renders a Teams-style reaction bar with one pill per active reaction type and an add-reaction button.
 *
 * @param target the kind of content being reacted to
 * @param targetId the target's id
 */
export function ReactionBar({ target, targetId }: ReactionBarProps) {
  const { t } = useTranslation()
  // `member` is persisted across reloads, unlike the in-memory `isAuthenticated` flag that resets on a hard load.
  const isAuthenticated = useAuthStore((s) => s.member !== null)
  const picker = useHoverPopover()
  const queryClient = useQueryClient()
  const queryKey = ["reactions", target, targetId]

  const pickMutation = useMutation({
    mutationFn: async ({ type, removing }: { type: ReactionType; removing: boolean }) => {
      if (removing) {
        await removeReaction(target, targetId)
      } else {
        await setReaction(target, targetId, type)
      }
      return getReactionSummary(target, targetId)
    },
    onMutate: async ({ type, removing }) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<ReactionSummary>(queryKey)
      if (previous) {
        const nextCounts = { ...previous.counts }
        if (previous.myReaction) {
          nextCounts[previous.myReaction] = Math.max(0, (nextCounts[previous.myReaction] ?? 0) - 1)
        }
        if (!removing) {
          nextCounts[type] = (nextCounts[type] ?? 0) + 1
        }
        queryClient.setQueryData<ReactionSummary>(queryKey, {
          ...previous,
          counts: nextCounts,
          myReaction: removing ? null : type,
          total: previous.total + (removing ? -1 : previous.myReaction ? 0 : 1),
        })
      }
      return { previous }
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
      toast.error(getErrorMessage(err))
    },
    onSuccess: (refreshed) => {
      queryClient.setQueryData(queryKey, refreshed)
    },
  })

  const { data: summary } = useQuery({
    queryKey,
    queryFn: () => getReactionSummary(target, targetId),
    // Non-critical decorative section: fail silently, just don't render reactions.
    meta: { silent: true },
    // Paused while a pick is in flight so the poll can't clobber its optimistic update.
    refetchInterval: () => (pickMutation.isPending ? false : POLL_INTERVAL_MS),
  })

  if (!summary) return null

  /**
   * Sets, switches, or removes the caller's reaction optimistically.
   *
   * @param type the reaction type that was picked
   */
  function handlePick(type: ReactionType) {
    picker.onOpenChange(false)
    if (!isAuthenticated) {
      toast.error(t("reactions.loginPrompt"))
      return
    }
    if (pickMutation.isPending || !summary) return
    pickMutation.mutate({ type, removing: summary.myReaction === type })
  }

  const activeTypes = REACTION_ORDER.filter((type) => (summary.counts[type] ?? 0) > 0)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {activeTypes.map((type) => (
        <ReactionPill
          key={type}
          type={type}
          count={summary.counts[type] ?? 0}
          names={summary.reactorNames[type] ?? []}
          isMine={summary.myReaction === type}
          disabled={pickMutation.isPending}
          onToggle={() => handlePick(type)}
        />
      ))}

      <Popover open={picker.open} onOpenChange={picker.onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            {...picker.hoverProps}
            {...picker.triggerProps}
            aria-label={t("reactions.addReaction")}
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-8 cursor-pointer items-center justify-center rounded-full border transition-colors"
          >
            <SmilePlus className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-1.5"
          align="start"
          onOpenAutoFocus={(event) => event.preventDefault()}
          {...picker.hoverProps}
        >
          <div className="flex items-center gap-1">
            {REACTION_ORDER.map((type) => (
              <Tooltip key={type}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => handlePick(type)}
                    aria-label={t(`reactions.types.${type}`)}
                    className={cn(
                      "flex size-9 cursor-pointer items-center justify-center rounded-full text-lg transition-transform hover:scale-125 hover:bg-muted",
                      summary.myReaction === type && "bg-primary/10",
                    )}
                  >
                    {REACTION_EMOJI[type]}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{t(`reactions.types.${type}`)}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
