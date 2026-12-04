import { Navigate, useLocation } from "react-router"
import { useAuthStore } from "@/store/authStore"
import { useSessionBootstrap } from "@/shared/hooks/use-session-bootstrap"
import type { Role } from "@/types/common"
import { LoadingSpinner } from "@/components/ui/loading-spinner"

interface ProtectedRouteProps {
  children: React.ReactNode
  /** When set, only members with this role may access; others get the Forbidden page. */
  requiredRole?: Role
  /** When set, only members whose role is one of these may access; others get Forbidden. */
  requiredRoles?: Role[]
}

/**
 * Guards its children behind authentication and an optional role check, redirecting otherwise.
 *
 * @param children the protected content to render once authorized
 * @param requiredRole when set, only members with this role may access; others see the Forbidden page
 * @param requiredRoles when set, only members whose role is one of these may access; others see the Forbidden page
 */
export function ProtectedRoute({ children, requiredRole, requiredRoles }: ProtectedRouteProps) {
  const accessToken = useAuthStore((s) => s.accessToken)
  const member = useAuthStore((s) => s.member)
  const location = useLocation()

  // The access token lives in memory only, so a fresh load must restore the session from the refresh cookie.
  const { restoring } = useSessionBootstrap()

  if (restoring) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  if (!accessToken) {
    return <Navigate to="/auth/sign-in" replace state={{ from: location.pathname }} />
  }

  // Build the set of allowed roles from either prop; an empty set means "any authenticated".
  const allowedRoles = requiredRoles ?? (requiredRole ? [requiredRole] : [])
  if (allowedRoles.length > 0 && (!member || !allowedRoles.includes(member.role))) {
    return <Navigate to="/errors/forbidden" replace />
  }

  return <>{children}</>
}
