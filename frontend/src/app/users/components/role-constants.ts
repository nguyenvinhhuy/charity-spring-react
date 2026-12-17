import type { Role } from "@/types/common"

export { STATUS_BADGE_ACTIVE, STATUS_BADGE_INACTIVE } from "@/lib/status-badges"

// Roles are a rank, not a status: neutral badges that step down in weight, leaving red/green for real states.
export const ROLE_BADGE_CLASSES: Record<Role, string> = {
  ADMIN: "border-transparent bg-foreground/10 text-foreground",
  CONTRIBUTOR: "border-transparent bg-muted text-foreground",
  MEMBER: "bg-transparent text-muted-foreground",
}
