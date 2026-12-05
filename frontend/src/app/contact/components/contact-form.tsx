"use client"

import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import type { TFunction } from "i18next"
import { useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { z } from "zod"
import { CircleCheck } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { submitInquiry } from "@/api/inquiries"
import { getErrorMessage } from "@/api/axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"

const MESSAGE_MAX = 1000

/**
 * Builds the contact form's zod schema with localized validation messages.
 *
 * @param t the translation function
 */
function buildContactSchema(t: TFunction) {
  return z.object({
    fullName: z.string().min(1, t("contactPublic.form.fullNameRequired")).max(150, t("contactPublic.form.fullNameMax")),
    email: z.email(t("contactPublic.form.emailInvalid")),
    subject: z.string().min(1, t("contactPublic.form.subjectRequired")).max(200, t("contactPublic.form.subjectMax")),
    message: z
      .string()
      .min(1, t("contactPublic.form.messageRequired"))
      .max(MESSAGE_MAX, t("contactPublic.form.messageMax")),
    // Honeypot: never shown to real users; a bot that autofills every input trips this.
    website: z.string().optional(),
  })
}

type ContactFormValues = z.infer<ReturnType<typeof buildContactSchema>>

const EMPTY_VALUES: ContactFormValues = {
  fullName: "",
  email: "",
  subject: "",
  message: "",
  website: "",
}

/** Renders the public contact form, submitting to the Inquiry API with honeypot + time-trap anti-spam fields. */
export function ContactForm() {
  const { t } = useTranslation()
  const contactSchema = useMemo(() => buildContactSchema(t), [t])
  // Lazy initializer so Date.now() is called exactly once, on first render.
  const [formRenderedAtMs] = useState(() => Date.now())

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY_VALUES,
  })
  const [sent, setSent] = useState(false)
  const messageLength = useWatch({ control: form.control, name: "message" }).length

  /**
   * Submits the form to the Inquiry API, resetting on success.
   *
   * @param values the validated form values
   */
  async function onSubmit(values: ContactFormValues) {
    try {
      await submitInquiry({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
        website: values.website,
        formRenderedAtMs,
      })
      form.reset(EMPTY_VALUES)
      setSent(true)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <CircleCheck className="size-7" />
        </span>
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold">{t("contactPublic.form.successTitle")}</h3>
          <p className="text-muted-foreground max-w-md text-sm">{t("contactPublic.form.success")}</p>
        </div>
        <Button variant="outline" onClick={() => setSent(false)}>
          {t("contactPublic.form.sendAnother")}
        </Button>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("contactPublic.form.fullNameLabel")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("contactPublic.form.emailLabel")}</FormLabel>
              <FormControl>
                <Input type="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("contactPublic.form.subjectLabel")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("contactPublic.form.messageLabel")}</FormLabel>
              <FormControl>
                <Textarea rows={8} className="min-h-40" {...field} />
              </FormControl>
              <div className="flex items-start justify-between gap-2">
                <FormMessage />
                <span
                  className={cn(
                    "ml-auto text-xs tabular-nums",
                    messageLength > MESSAGE_MAX ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {messageLength}/{MESSAGE_MAX}
                </span>
              </div>
            </FormItem>
          )}
        />

        {/* Honeypot: hidden from real users, positioned off-screen so no visual/label is needed. */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px]"
          {...form.register("website")}
        />

        <Button type="submit" disabled={form.formState.isSubmitting} className="w-fit">
          {form.formState.isSubmitting ? t("contactPublic.form.sending") : t("contactPublic.form.submitButton")}
        </Button>
      </form>
    </Form>
  )
}
