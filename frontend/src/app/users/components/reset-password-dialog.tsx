"use client"

import { useMemo, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Dices } from "lucide-react"
import { resetMemberPassword } from "@/api/members"
import { getErrorMessage } from "@/api/axios"
import { buildPasswordFieldSchema } from "@/lib/validation/password"
import type { Member } from "@/types/member"
import { CopyButton } from "@/shared/components/copy-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const GENERATED_PASSWORD_LENGTH = 12
// Characters that are easy to read aloud or retype; look-alikes (0/O, 1/l/I) are left out.
const LOWERCASE = "abcdefghijkmnopqrstuvwxyz"
const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ"
const DIGITS = "23456789"
const SPECIALS = "!@#$%&*?"
const ALL_CHARS = LOWERCASE + UPPERCASE + DIGITS + SPECIALS

interface ResetPasswordDialogProps {
  member: Member | null
  onOpenChange: (open: boolean) => void
}

/**
 * Returns a uniformly random index below the bound using the browser's cryptographic random source.
 *
 * @param bound the exclusive upper limit
 */
function randomIndex(bound: number): number {
  const limit = Math.floor(0x100000000 / bound) * bound
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % bound
}

/** Builds a random password that always satisfies the club's policy (upper, digit, special, 8+ characters). */
function generatePassword(): string {
  /**
   * Picks one random character from the given set.
   *
   * @param chars the characters to choose from
   */
  const pick = (chars: string) => chars[randomIndex(chars.length)]
  const chars = [pick(UPPERCASE), pick(DIGITS), pick(SPECIALS), pick(LOWERCASE)]
  while (chars.length < GENERATED_PASSWORD_LENGTH) chars.push(pick(ALL_CHARS))
  // Fisher-Yates shuffle so the guaranteed characters are not always at the front.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join("")
}

/**
 * Dialog where an ADMIN sets a new password for a member who forgot theirs.
 *
 * @param member the member whose password is reset, or null when the dialog is closed
 * @param onOpenChange invoked when the dialog's open state should change
 */
export function ResetPasswordDialog({ member, onOpenChange }: ResetPasswordDialogProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => buildPasswordFieldSchema(t), [t])
  const [password, setPassword] = useState("")
  const [touched, setTouched] = useState(false)

  const validation = schema.safeParse(password)
  const errorMessage = touched && !validation.success ? validation.error.issues[0]?.message : null

  const resetMutation = useMutation({
    mutationFn: () => resetMemberPassword(member!.id, password),
    onSuccess: () => {
      toast.success(t("users.editDialog.resetPasswordDialog.success"))
      handleOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  /**
   * Forwards the open state and clears the typed password whenever the dialog closes.
   *
   * @param open whether the dialog should be open
   */
  function handleOpenChange(open: boolean) {
    if (!open) {
      setPassword("")
      setTouched(false)
    }
    onOpenChange(open)
  }

  /** Fills the field with a fresh random password that meets the policy. */
  function handleGenerate() {
    setPassword(generatePassword())
    setTouched(true)
  }

  /** Validates the field and submits the reset when the password meets the policy. */
  function handleSubmit() {
    setTouched(true)
    if (validation.success) resetMutation.mutate()
  }

  return (
    <Dialog open={member !== null} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("users.editDialog.resetPasswordDialog.title", { name: member?.fullName ?? "" })}</DialogTitle>
          <DialogDescription>{t("users.editDialog.resetPasswordDialog.description")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-2">
          <Label htmlFor="reset-password">{t("users.editDialog.resetPasswordDialog.passwordLabel")}</Label>
          <div className="flex items-center gap-1">
            <Input
              id="reset-password"
              autoComplete="off"
              spellCheck={false}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setTouched(true)
              }}
              aria-invalid={errorMessage !== null}
              className="font-mono"
            />
            <CopyButton text={password} label={t("users.editDialog.resetPasswordDialog.copyLabel")} />
          </div>
          {errorMessage && <p className="text-destructive text-sm">{errorMessage}</p>}
          <Button type="button" variant="outline" size="sm" className="w-fit" onClick={handleGenerate}>
            <Dices className="size-4" />
            {t("users.editDialog.resetPasswordDialog.generate")}
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {t("users.editDialog.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={resetMutation.isPending}>
            {resetMutation.isPending
              ? t("users.editDialog.resetPasswordDialog.confirming")
              : t("users.editDialog.resetPasswordDialog.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
