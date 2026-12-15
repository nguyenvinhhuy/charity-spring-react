"use client"

import { useTranslation } from "react-i18next"

import enFlag from "@/assets/images/en.svg"
import vnFlag from "@/assets/images/vn.svg"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { LANG_STORAGE_KEY, SUPPORTED_LANGUAGES, type Language } from "@/i18n"

const FLAGS: Record<Language, string> = {
  vi: vnFlag,
  en: enFlag,
}

/** Header button that switches the UI language in one click, showing the flag of the language it switches to. */
export function LanguageToggle() {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage as Language) in FLAGS ? (i18n.resolvedLanguage as Language) : "vi"
  const next = SUPPORTED_LANGUAGES[(SUPPORTED_LANGUAGES.indexOf(current) + 1) % SUPPORTED_LANGUAGES.length]
  const toggleLabel = t("language.switchTo", { language: t(`language.${next}`) })

  /** Switches to the next supported language and persists the choice for future visits. */
  function toggleLanguage() {
    void i18n.changeLanguage(next)
    localStorage.setItem(LANG_STORAGE_KEY, next)
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="cursor-pointer"
          aria-label={toggleLabel}
          onClick={toggleLanguage}
        >
          <img src={FLAGS[next]} alt="" aria-hidden="true" className="h-4 w-6 rounded-[2px] object-cover" />
          <span className="sr-only">{toggleLabel}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{toggleLabel}</TooltipContent>
    </Tooltip>
  )
}
