import { useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import { getMe } from "@/api/auth"
import { useAuthStore } from "@/store/authStore"

interface UseSessionBootstrapOptions {
  /** Set false to skip the check entirely (e.g. a visitor with no stored profile has nothing to restore). */
  enabled?: boolean
}

/**
 * Restores a session after a fresh page load by asking the server who the user is.
 *
 * @param enabled whether to run the check at all; defaults to true
 * @return `restoring` while the token is being recovered, `inFlight` while the request is running
 */
export function useSessionBootstrap({ enabled = true }: UseSessionBootstrapOptions = {}) {
  const accessToken = useAuthStore((s) => s.accessToken)
  const member = useAuthStore((s) => s.member)
  const setMember = useAuthStore((s) => s.setMember)
  const clear = useAuthStore((s) => s.clear)

  // With no in-memory token, getMe's 401 triggers the axios refresh that trades the HttpOnly cookie for a new one.
  const query = useQuery({
    queryKey: ["auth", "bootstrap"],
    queryFn: getMe,
    enabled: enabled && !accessToken,
    retry: false,
    // Always ask the server on mount: a cached success from before a logout would otherwise resurrect the profile.
    staleTime: 0,
    gcTime: 0,
    meta: { silent: true }, // "not logged in" is the common case here, not a user-facing error
  })

  useEffect(() => {
    if (query.isSuccess) setMember(query.data)
    if (query.isError) clear()
  }, [query.isSuccess, query.isError, query.data, setMember, clear])

  // The refresh stores the token while the retried request is still running, and the member lands even later via effect.
  const profilePending = query.isSuccess && !member
  const requestPending = query.isPending && (!accessToken || query.fetchStatus === "fetching")

  return {
    restoring: enabled && (requestPending || profilePending),
    inFlight: query.fetchStatus === "fetching",
  }
}
