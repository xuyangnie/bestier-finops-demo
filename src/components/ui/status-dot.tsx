import * as React from 'react'
import { cn } from '@/lib/utils'

type StatusDotTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

interface StatusDotProps extends React.ComponentProps<'span'> {
  tone?: StatusDotTone
  label?: React.ReactNode
}

const TONE_STYLES: Record<StatusDotTone, { dot: string; text: string }> = {
  neutral: {
    dot: 'bg-muted-foreground/60',
    text: 'text-muted-foreground',
  },
  success: {
    dot: 'bg-emerald-500',
    text: 'text-foreground',
  },
  warning: {
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
  },
  danger: {
    dot: 'bg-red-500',
    text: 'text-destructive',
  },
  info: {
    dot: 'bg-sky-500',
    text: 'text-foreground',
  },
}

function StatusDot({
  tone = 'neutral',
  label,
  children,
  className,
  ...props
}: StatusDotProps) {
  const styles = TONE_STYLES[tone]

  return (
    <span
      data-slot='status-dot'
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
        styles.text,
        className
      )}
      {...props}
    >
      <span
        aria-hidden='true'
        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', styles.dot)}
      />
      <span>{label ?? children}</span>
    </span>
  )
}

export { StatusDot, type StatusDotProps, type StatusDotTone }
