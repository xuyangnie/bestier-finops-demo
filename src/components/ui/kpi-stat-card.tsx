import * as React from 'react'
import { Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface KpiStatCardProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** 顶行单行标题（建议 ≤ 10 字） */
  title: React.ReactNode
  /** 可选口径说明文案，传入后在标题旁渲染 ⓘ Tooltip */
  tooltip?: React.ReactNode
  /** 可选自定义 ⓘ / Tooltip / Popover 插槽，紧跟标题右侧 */
  infoSlot?: React.ReactNode
  /** 顶行右侧单行次要标签（强制不折行） */
  meta?: React.ReactNode
  /** 中行单行主数值（默认中性黑等宽数字） */
  value: React.ReactNode
  /** 中行右侧可选轻量副数值（如 TACOS / 含在途天数） */
  subValue?: React.ReactNode
  /** 底行单行对比或辅助说明（强制单行 truncate） */
  footer?: React.ReactNode
  valueClassName?: string
  footerClassName?: string
}

function KpiStatCard({
  title,
  tooltip,
  infoSlot,
  meta,
  value,
  subValue,
  footer,
  className,
  valueClassName,
  footerClassName,
  ...props
}: KpiStatCardProps) {
  return (
    <div
      data-slot='kpi-stat-card'
      className={cn(
        'flex min-w-0 flex-col justify-between gap-2 rounded-xl border bg-card px-4 py-3.5 text-card-foreground shadow-xs',
        className
      )}
      {...props}
    >
      {/* 顶行：单行标题 + 可选 ⓘ/tooltip 插槽 + 右侧单行次要标签 */}
      <div className='flex min-w-0 items-center justify-between gap-1.5'>
        <div className='flex min-w-0 items-center gap-1'>
          <span className='truncate text-xs font-medium whitespace-nowrap text-muted-foreground'>
            {title}
          </span>
          {tooltip ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  aria-label='口径说明'
                  className='inline-flex shrink-0 items-center text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none'
                >
                  <Info className='size-3.5' />
                </button>
              </TooltipTrigger>
              <TooltipContent className='max-w-xs text-xs leading-relaxed'>
                {tooltip}
              </TooltipContent>
            </Tooltip>
          ) : null}
          {infoSlot ? (
            <span className='inline-flex shrink-0 items-center'>{infoSlot}</span>
          ) : null}
        </div>
        {meta !== undefined && meta !== null ? (
          <div className='shrink-0 text-xs whitespace-nowrap text-muted-foreground'>
            {meta}
          </div>
        ) : null}
      </div>

      {/* 中行：单行大号等宽数字 */}
      <div className='flex min-w-0 items-baseline justify-between gap-2'>
        <div
          className={cn(
            'truncate text-2xl leading-tight font-semibold tracking-tight whitespace-nowrap text-foreground tabular-nums',
            valueClassName
          )}
        >
          {value}
        </div>
        {subValue !== undefined && subValue !== null ? (
          <div className='shrink-0 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums'>
            {subValue}
          </div>
        ) : null}
      </div>

      {/* 底行：单行 truncate 对比/辅助说明 */}
      {footer !== undefined && footer !== null ? (
        <div
          className={cn(
            'truncate text-xs text-muted-foreground',
            footerClassName
          )}
        >
          {footer}
        </div>
      ) : null}
    </div>
  )
}

export { KpiStatCard, type KpiStatCardProps }
