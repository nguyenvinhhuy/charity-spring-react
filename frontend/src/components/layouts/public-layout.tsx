"use client"

import { useState, type ReactNode } from "react"
import { Link, NavLink, useLocation, useNavigate } from "react-router"
import { useTranslation } from "react-i18next"
import {
  ChevronDown,
  CircleUser,
  FileText,
  HeartHandshake,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircleQuestion,
  Newspaper,
  Phone,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { logout } from "@/api/auth"
import { useAuthStore } from "@/store/authStore"
import type { Role } from "@/types/common"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ModeToggle } from "@/components/mode-toggle"
import { LanguageToggle } from "@/components/language-toggle"
import { ScrollToTopButton } from "@/components/scroll-to-top-button"
import { FacebookPageWidget } from "@/components/facebook-page-widget"
import { FACEBOOK_PAGE_URL, MAPS_URL } from "@/shared/config/site"
import { NotificationBell } from "@/components/notification-bell"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const STAFF_ROLES: Role[] = ["ADMIN", "CONTRIBUTOR"]

interface NavLinkItem {
  to: string
  labelKey: string
  icon: LucideIcon
}

/** Always-visible top-level links. */
const PRIMARY_NAV: NavLinkItem[] = [
  { to: "/", labelKey: "nav.home", icon: Home },
  { to: "/programs", labelKey: "nav.programs", icon: Layers },
  { to: "/campaigns", labelKey: "nav.campaigns", icon: HeartHandshake },
  { to: "/news", labelKey: "nav.news", icon: Newspaper },
]

/** Secondary links, grouped under an "About us" dropdown on desktop so the header never overflows. */
const ABOUT_NAV: NavLinkItem[] = [
  { to: "/about", labelKey: "nav.about", icon: Info },
  { to: "/faqs", labelKey: "nav.faqs", icon: MessageCircleQuestion },
  { to: "/contact", labelKey: "nav.contact", icon: Mail },
]

/** The financial-transparency page: a header pill on every screen, and a plain link in the menu sheet and footer. */
const STATEMENTS_NAV: NavLinkItem = { to: "/statements", labelKey: "nav.statements", icon: FileText }

const NAV_LINKS: NavLinkItem[] = [...PRIMARY_NAV, STATEMENTS_NAV, ...ABOUT_NAV]

/** Base classes of a desktop nav link; the active route gets the primary color. */
const DESKTOP_LINK_CLASS = "hover:text-primary rounded-md px-3 py-2 transition-colors"

interface PublicLayoutProps {
  children: ReactNode
  title?: string
  description?: string
  fullBleed?: boolean
}

/**
 * Renders the public site shell: header, footer, and the page content with an optional heading.
 *
 * @param children the page content
 * @param title optional page heading
 * @param description optional supporting text shown under the title
 * @param fullBleed render children edge to edge so the page can lay out its own full-width bands
 */
export function PublicLayout({ children, title, description, fullBleed = false }: PublicLayoutProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const member = useAuthStore((s) => s.member)
  const clear = useAuthStore((s) => s.clear)
  const isStaff = member ? STAFF_ROLES.includes(member.role) : false
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const aboutActive = ABOUT_NAV.some((link) => pathname.startsWith(link.to))

  /** Revokes the session server-side, clears local auth state, and returns to sign-in. */
  async function handleLogout() {
    try {
      await logout()
    } catch {
      // Ignore network errors: clear the client session regardless.
    }
    clear()
    setMobileMenuOpen(false)
    toast.success(t("profile.loggedOut"))
    navigate("/auth/sign-in", { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-background sticky top-0 z-40 border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 lg:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2 font-medium">
            <Logo size={32} className="shrink-0" />
            <span className="truncate">Hương Sen</span>
          </Link>

          {/* Desktop nav (lg and up): the main links plus an "About us" dropdown for the rest. */}
          <nav className="hidden items-center gap-1 text-sm font-medium lg:flex">
            {PRIMARY_NAV.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) => cn(DESKTOP_LINK_CLASS, isActive && "text-primary")}
              >
                {t(link.labelKey)}
              </NavLink>
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    DESKTOP_LINK_CLASS,
                    "flex cursor-pointer items-center gap-1",
                    aboutActive && "text-primary",
                  )}
                >
                  {t("nav.aboutClub")}
                  <ChevronDown className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-48">
                {ABOUT_NAV.map((link) => (
                  <DropdownMenuItem key={link.to} asChild className="cursor-pointer">
                    <Link to={link.to}>
                      <link.icon />
                      {t(link.labelKey)}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              className={cn(
                "border-primary/40 text-primary hover:bg-primary/10 hover:text-primary h-9 rounded-full px-3",
                pathname.startsWith(STATEMENTS_NAV.to) && "bg-primary/10",
              )}
            >
              <Link to={STATEMENTS_NAV.to}>
                <FileText />
                {t("nav.statements")}
              </Link>
            </Button>
            {/* On phones/tablets these two live inside the menu Sheet to keep the bar uncluttered. */}
            <div className="hidden items-center gap-2 lg:flex">
              <LanguageToggle />
              <ModeToggle />
            </div>
            <NotificationBell />

            {/* Desktop-only: full auth controls (nav links + these fit fine at lg and up). */}
            <div className="hidden lg:block">
              {member ? (
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="cursor-pointer"
                          aria-label={t("common.accountMenu")}
                        >
                          <Logo size={20} />
                        </Button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>{t("common.accountMenu")}</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="end" className="min-w-56">
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col text-sm">
                        <span className="truncate font-medium">{member.fullName}</span>
                        <span className="text-muted-foreground truncate text-xs">{member.email}</span>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="cursor-pointer">
                      <Link to="/profile">
                        <CircleUser />
                        {t("userMenu.profile")}
                      </Link>
                    </DropdownMenuItem>
                    {isStaff && (
                      <DropdownMenuItem asChild className="cursor-pointer">
                        <Link to="/dashboard">
                          <LayoutDashboard />
                          {t("nav.dashboard")}
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="cursor-pointer" onClick={handleLogout}>
                      <LogOut />
                      {t("userMenu.logout")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="flex items-center gap-2">
                  <Button variant="outline" asChild>
                    <Link to="/auth/sign-in">{t("auth.login")}</Link>
                  </Button>
                  <Button asChild>
                    <Link to="/auth/sign-up">{t("auth.signUp")}</Link>
                  </Button>
                </div>
              )}
            </div>

            {/* Below lg: hamburger opening a Sheet with nav links, settings and account actions. */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SheetTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-10 cursor-pointer lg:hidden"
                      aria-label={t("common.openMenu")}
                    >
                      <Menu />
                    </Button>
                  </SheetTrigger>
                </TooltipTrigger>
                <TooltipContent>{t("common.openMenu")}</TooltipContent>
              </Tooltip>
              <SheetContent
                side="right"
                className="gap-0 p-0"
                // Radix would focus the language toggle and pop its tooltip open, so focus the panel instead.
                onOpenAutoFocus={(event) => {
                  event.preventDefault()
                  ;(event.currentTarget as HTMLElement | null)?.focus()
                }}
              >
                <SheetHeader className="border-b p-4">
                  <SheetTitle className="flex items-center gap-2">
                    <Logo size={24} />
                    <span>Hương Sen</span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-1 overflow-y-auto p-3">
                  {NAV_LINKS.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.to === "/"}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                          isActive ? "bg-primary/10 text-primary" : "hover:bg-accent hover:text-accent-foreground",
                        )
                      }
                    >
                      <link.icon className="size-4" />
                      {t(link.labelKey)}
                    </NavLink>
                  ))}
                </nav>

                <div className="mt-auto flex flex-col gap-3 border-t p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground text-sm">{t("language.title")}</span>
                    <LanguageToggle />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground text-sm">{t("common.appearance")}</span>
                    <ModeToggle />
                  </div>
                  <Separator />
                  {member ? (
                    <>
                      <div className="flex flex-col text-sm">
                        <span className="truncate font-medium">{member.fullName}</span>
                        <span className="text-muted-foreground truncate text-xs">{member.email}</span>
                      </div>
                      <Button
                        variant="ghost"
                        className="justify-start"
                        asChild
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Link to="/profile">
                          <CircleUser />
                          {t("userMenu.profile")}
                        </Link>
                      </Button>
                      {isStaff && (
                        <Button
                          variant="ghost"
                          className="justify-start"
                          asChild
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Link to="/dashboard">
                            <LayoutDashboard />
                            {t("nav.dashboard")}
                          </Link>
                        </Button>
                      )}
                      <Button variant="ghost" className="justify-start" onClick={handleLogout}>
                        <LogOut />
                        {t("userMenu.logout")}
                      </Button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" asChild onClick={() => setMobileMenuOpen(false)}>
                        <Link to="/auth/sign-in">{t("auth.login")}</Link>
                      </Button>
                      <Button asChild onClick={() => setMobileMenuOpen(false)}>
                        <Link to="/auth/sign-up">{t("auth.signUp")}</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {fullBleed ? (
          children
        ) : (
          <div className="mx-auto max-w-6xl px-4 py-6 lg:px-6">
            {title && (
              <div className="mb-6 flex flex-col gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                {description && <p className="text-muted-foreground">{description}</p>}
              </div>
            )}
            {children}
          </div>
        )}
      </main>

      <footer className="bg-deep text-deep-foreground">
        <div className="mx-auto max-w-6xl px-4 py-10 lg:px-6">
          <div className="grid gap-10 sm:grid-cols-3">
            <div className="flex flex-col items-start gap-4">
              <Link to="/" className="flex items-center gap-2 font-medium">
                <Logo size={28} />
                <span>Hương Sen</span>
              </Link>
              <p className="text-deep-muted text-sm">{t("auth.tagline")}</p>
              <ul className="flex w-fit flex-col gap-3 text-sm">
                <li className="flex items-start gap-2.5">
                  <MapPin className="text-deep-muted mt-0.5 size-4 shrink-0" />
                  <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-deep-muted transition-colors hover:underline"
                  >
                    {t("contactPublic.addressValue")}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <Phone className="text-deep-muted mt-0.5 size-4 shrink-0" />
                  <a
                    href={`tel:${t("contactPublic.phoneValue").replace(/\s/g, "")}`}
                    className="hover:text-deep-muted transition-colors hover:underline"
                  >
                    {t("contactPublic.phoneValue")}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <Mail className="text-deep-muted mt-0.5 size-4 shrink-0" />
                  <a
                    href={`mailto:${t("contactPublic.emailValue")}`}
                    className="hover:text-deep-muted transition-colors hover:underline"
                  >
                    {t("contactPublic.emailValue")}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-deep-muted mb-4 text-xs font-semibold tracking-widest uppercase">
                {t("footer.quickLinks")}
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm">
                {NAV_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="hover:text-deep-muted transition-colors">
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-deep-muted mb-4 text-xs font-semibold tracking-widest uppercase">
                {t("footer.followUs")}
              </h3>
              <FacebookPageWidget pageUrl={FACEBOOK_PAGE_URL} />
            </div>
          </div>

          <Separator className="bg-deep-foreground/15 my-6" />

          <div className="flex flex-wrap items-center justify-center gap-2 text-center">
            <p className="text-deep-muted text-sm">
              © {new Date().getFullYear()} {t("auth.orgName")}
            </p>
            <span className="text-deep-muted/50 text-sm">•</span>
            <p className="text-deep-muted text-sm">{t("footer.madeWith")}</p>
          </div>
        </div>
      </footer>

      <ScrollToTopButton />
    </div>
  )
}
