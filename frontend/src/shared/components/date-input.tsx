import { useState } from "react"
import { format, isValid, parse } from "date-fns"
import { CalendarIcon, XIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// Wire format of the API and the native inputs this replaces, so forms and schemas keep their string values.
const VALUE_FORMAT = "yyyy-MM-dd"
// Same padded day/month/year as formatDate, in both UI languages.
const DISPLAY_FORMAT = "dd/MM/yyyy"
// Year dropdown reaches back far enough for a date of birth and a few years ahead for planned campaigns.
const FIRST_YEAR = 1940
const YEARS_AHEAD = 10
const LAST_MONTH = 11

interface DateInputProps extends Omit<React.ComponentProps<"button">, "value" | "onChange"> {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
}

/**
 * Renders a date field that opens the app's localized calendar, shows dd/MM/yyyy and clears with a trailing X.
 *
 * @param props.value the selected date as yyyy-MM-dd, or empty for none
 * @param props.onChange receives the new date as yyyy-MM-dd, or an empty string when cleared
 * @param props.placeholder text shown while no date is selected
 * @param props.className extra classes for the trigger button
 * @param props.disabled whether the field can be opened
 */
export function DateInput({ value, onChange, placeholder, className, disabled, ...props }: DateInputProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const parsed = value ? parse(value, VALUE_FORMAT, new Date()) : undefined
  const selected = parsed && isValid(parsed) ? parsed : undefined
  const lastYear = new Date().getFullYear() + YEARS_AHEAD

  /**
   * Reports the picked (or cleared) date in the wire format and closes the calendar.
   *
   * @param date the picked day, or undefined to clear the field
   */
  function handleSelect(date: Date | undefined) {
    onChange(date ? format(date, VALUE_FORMAT) : "")
    setOpen(false)
  }

  return (
    <div className="relative w-full">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "border-input dark:bg-input/30 w-full justify-start gap-2 bg-transparent px-3",
              "text-base font-normal tabular-nums md:text-sm",
              "text-foreground hover:text-foreground hover:bg-transparent dark:hover:bg-input/30",
              !selected && "text-muted-foreground hover:text-muted-foreground",
              selected && !disabled && "pr-10",
              className,
            )}
            {...props}
          >
            <CalendarIcon className="text-muted-foreground" />
            {selected ? format(selected, DISPLAY_FORMAT) : (placeholder ?? t("common.pickDate"))}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={handleSelect}
            captionLayout="dropdown"
            startMonth={new Date(FIRST_YEAR, 0)}
            endMonth={new Date(lastYear, LAST_MONTH)}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {selected && !disabled && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("common.clearDate")}
              className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 size-7 -translate-y-1/2"
              onClick={() => handleSelect(undefined)}
            >
              <XIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("common.clearDate")}</TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
