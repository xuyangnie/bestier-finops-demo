import { useState } from 'react'
import { Calendar as CalendarIcon, ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export function formatYmd(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export interface DatePickerPreset {
  label: string
  date: Date
}

export interface ReconDatePickerProps {
  selectedDate: Date | undefined
  onSelectDate: (date: Date | undefined) => void
  allLabel?: string
  allowClear?: boolean
  presets?: DatePickerPreset[]
  className?: string
}

const DEFAULT_MONTH = new Date(2026, 1, 1)
const TODAY_DEMO_DATE = new Date(2026, 1, 28)

export function ReconDatePicker({
  selectedDate,
  onSelectDate,
  allLabel = '2026-02 整月',
  allowClear = true,
  presets,
  className,
}: ReconDatePickerProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className={cn(
            'h-8 gap-1.5 border bg-background px-2.5 text-xs font-normal',
            className
          )}
        >
          <CalendarIcon className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
          <span className='tabular-nums'>
            {selectedDate ? formatYmd(selectedDate) : allLabel}
          </span>
          {allowClear && selectedDate && (
            <span
              role='button'
              tabIndex={0}
              aria-label='清除所选日期'
              className='ms-0.5 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground'
              onClick={(e) => {
                e.stopPropagation()
                onSelectDate(undefined)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onSelectDate(undefined)
                }
              }}
            >
              <X className='h-3 w-3' />
            </span>
          )}
          <ChevronDown className='h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-70' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-auto p-0'>
        <Calendar
          mode='single'
          defaultMonth={selectedDate ?? DEFAULT_MONTH}
          selected={selectedDate}
          onSelect={(day) => {
            if (!day && !allowClear) return
            onSelectDate(day)
            setOpen(false)
          }}
        />
        {presets && presets.length > 0 && (
          <div className='border-t px-3 py-2'>
            <div className='mb-1.5 text-[11px] font-medium text-muted-foreground'>
              快捷演示日期
            </div>
            <div className='flex flex-col gap-1'>
              {presets.map((preset) => {
                const isActive =
                  Boolean(selectedDate) &&
                  formatYmd(selectedDate!) === formatYmd(preset.date)
                return (
                  <Button
                    key={preset.label}
                    type='button'
                    variant={isActive ? 'secondary' : 'ghost'}
                    size='sm'
                    className='h-7 justify-start px-2 text-xs font-normal'
                    onClick={() => {
                      onSelectDate(preset.date)
                      setOpen(false)
                    }}
                  >
                    {preset.label}
                  </Button>
                )
              })}
            </div>
          </div>
        )}
        <div className='flex items-center justify-between gap-2 border-t px-3 py-2'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='h-6 px-2 text-xs'
            onClick={() => {
              onSelectDate(TODAY_DEMO_DATE)
              setOpen(false)
            }}
          >
            今日 02-28
          </Button>
          {allowClear && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='h-6 px-2 text-xs'
              onClick={() => {
                onSelectDate(undefined)
                setOpen(false)
              }}
            >
              查看 {allLabel}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
