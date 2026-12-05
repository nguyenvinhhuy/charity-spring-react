"use client"

import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import {
  ArrowUpRight,
  Clock,
  Facebook,
  Mail,
  MapPin,
  MessageCircleQuestion,
  Phone,
  type LucideIcon,
} from "lucide-react"
import { PublicLayout } from "@/components/layouts/public-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FACEBOOK_PAGE_URL, MAPS_URL } from "@/shared/config/site"
import { ContactForm } from "./components/contact-form"

/**
 * Renders one contact channel as a tappable card: icon, label, value and an arrow hinting it opens something.
 *
 * @param icon the channel's icon
 * @param label the channel name
 * @param value the address, number or email shown
 * @param href the link opened on tap (maps, tel: or mailto:)
 * @param external whether the link opens in a new tab
 */
function ContactChannel({
  icon: Icon,
  label,
  value,
  href,
  external = false,
}: {
  icon: LucideIcon
  label: string
  value: string
  href: string
  external?: boolean
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="group hover:bg-muted/60 flex min-h-16 items-center gap-4 rounded-xl border p-4 transition-colors"
    >
      <span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-full">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-muted-foreground block text-xs">{label}</span>
        <span className="block font-medium break-words">{value}</span>
      </span>
      <ArrowUpRight className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-colors" />
    </a>
  )
}

/** Renders the public Contact page: tappable contact channels beside the message form. */
export default function ContactPage() {
  const { t } = useTranslation()
  const address = t("contactPublic.addressValue")
  const phone = t("contactPublic.phoneValue")
  const email = t("contactPublic.emailValue")

  return (
    <PublicLayout title={t("contactPublic.title")} description={t("contactPublic.description")}>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-1">
          <ContactChannel
            icon={MapPin}
            label={t("contactPublic.addressLabel")}
            value={address}
            href={MAPS_URL}
            external
          />
          <ContactChannel
            icon={Phone}
            label={t("contactPublic.phoneLabel")}
            value={phone}
            href={`tel:${phone.replace(/\s/g, "")}`}
          />
          <ContactChannel icon={Mail} label={t("contactPublic.emailLabel")} value={email} href={`mailto:${email}`} />
          <ContactChannel
            icon={Facebook}
            label={t("contactPublic.facebookLabel")}
            value={t("contactPublic.facebookValue")}
            href={FACEBOOK_PAGE_URL}
            external
          />
          <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
            <MessageCircleQuestion className="size-4 shrink-0" />
            <span>
              {t("contactPublic.faqHint")}{" "}
              <Link to="/faqs" className="text-primary font-medium hover:underline">
                {t("contactPublic.faqLink")}
              </Link>
            </span>
          </p>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{t("contactPublic.formTitle")}</CardTitle>
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <Clock className="size-4 shrink-0" />
                {t("contactPublic.responseTime")}
              </p>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </PublicLayout>
  )
}
