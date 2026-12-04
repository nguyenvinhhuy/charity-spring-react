import { Navigate } from "react-router"
import { useAuthStore } from "@/store/authStore"
import { useSessionBootstrap } from "@/shared/hooks/use-session-bootstrap"
import { LoadingSpinner } from "@/components/ui/loading-spinner"

interface GuestOnlyRouteProps {
  children: React.ReactNode
}

/**
 * Keeps signed-in members off the sign-in / sign-up pages by sending them to where a fresh login would land.
 *
 * @param children the guest-only content (an auth form) rendered for visitors who aren't signed in
 */
export function GuestOnlyRoute({ children }: GuestOnlyRouteProps) {
  const accessToken = useAuthStore((s) => s.accessToken)
  const member = useAuthStore((s) => s.member)

  // A stored profile may be stale, so confirm it with the server first; guests with none skip the check.
  const { restoring, inFlight } = useSessionBootstrap({ enabled: member !== null })

  if (restoring || inFlight) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  if (accessToken && member) {
    const isStaff = member.role === "ADMIN" || member.role === "CONTRIBUTOR"
    return <Navigate to={isStaff ? "/dashboard" : "/"} replace />
  }

  return <>{children}</>
}
