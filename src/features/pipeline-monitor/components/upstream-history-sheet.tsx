import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  History,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { DailyRunStatus, UpstreamSyncJob } from '../data'

interface UpstreamHistorySheetProps {
  job: UpstreamSyncJob | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isWayfairPatched: boolean
  onOpenAiDiagnose: () => void
  onOpenBackfill: () => void
}

export function UpstreamHistorySheet({
  job,
  open,
  onOpenChange,
  isWayfairPatched,
  onOpenAiDiagnose,
  onOpenBackfill,
}: UpstreamHistorySheetProps) {
  if (!job) return null

  const recentRuns = [...job.dailyHistory14d].reverse()

  const getCellTone = (status: DailyRunStatus) => {
    switch (status) {
      case 'Success':
        return 'bg-emerald-500/85 hover:bg-emerald-500 border-emerald-600/20'
      case 'Delayed':
        return 'bg-amber-500/85 hover:bg-amber-500 border-amber-600/20'
      case 'Failed':
        return 'bg-rose-500/90 hover:bg-rose-500 border-rose-600/20'
    }
  }

  const renderRunBadge = (status: DailyRunStatus) => {
    switch (status) {
      case 'Success':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          >
            <CheckCircle2 className='h-3 w-3' />
            正常入库
          </Badge>
        )
      case 'Delayed':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          >
            <Clock className='h-3 w-3' />
            延迟到达
          </Badge>
        )
      case 'Failed':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
          >
            <XCircle className='h-3 w-3' />
            拉取失败
          </Badge>
        )
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant='secondary'>{job.domain}</Badge>
            <Badge variant='outline'>{job.sourceSystem}</Badge>
            {job.status === 'Failed' ? (
              <Badge
                variant='outline'
                className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
              >
                <XCircle className='h-3 w-3' />
                FAILED
              </Badge>
            ) : (
              <Badge
                variant='outline'
                className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              >
                <CheckCircle2 className='h-3 w-3' />
                SUCCESS
              </Badge>
            )}
          </div>
          <SheetTitle className='mt-1 font-mono text-base'>
            {job.name}
          </SheetTitle>
          <SheetDescription className='text-xs'>
            {job.label} · 调度周期：{job.schedule} · 最近执行：{job.lastRunAt}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          <div className='space-y-6'>
            {job.errorBrief && (
              <div className='flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3.5 text-xs text-rose-700 dark:text-rose-400'>
                <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0' />
                <div className='space-y-1'>
                  <div className='font-semibold'>最新异常摘要</div>
                  <div className='font-mono break-all'>{job.errorBrief}</div>
                </div>
              </div>
            )}

            {/* 1. 近 14 天每日拉取状态条 */}
            <section className='space-y-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                  <CalendarDays className='h-4 w-4 text-primary' />
                  近 14 天每日拉取状态条
                </h3>
                <div className='flex items-center gap-3 text-[11px] text-muted-foreground'>
                  <span className='inline-flex items-center gap-1'>
                    <span className='h-2.5 w-2.5 rounded-xs bg-emerald-500' />
                    正常
                  </span>
                  <span className='inline-flex items-center gap-1'>
                    <span className='h-2.5 w-2.5 rounded-xs bg-amber-500' />
                    延迟
                  </span>
                  <span className='inline-flex items-center gap-1'>
                    <span className='h-2.5 w-2.5 rounded-xs bg-rose-500' />
                    失败
                  </span>
                </div>
              </div>

              <TooltipProvider delayDuration={100}>
                <div className='rounded-lg border bg-muted/20 p-3.5'>
                  <div className='grid grid-cols-7 gap-2 sm:grid-cols-14'>
                    {job.dailyHistory14d.map((day) => (
                      <Tooltip key={day.fullDate}>
                        <TooltipTrigger asChild>
                          <div className='flex flex-col items-center gap-1.5'>
                            <div
                              className={`h-8 w-full cursor-pointer rounded-sm border transition-opacity ${getCellTone(day.status)}`}
                            />
                            <span className='text-[10px] text-muted-foreground tabular-nums'>
                              {day.date}
                            </span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side='top' className='text-xs'>
                          <div className='font-semibold tabular-nums'>
                            {day.fullDate}
                          </div>
                          <div className='tabular-nums'>
                            到达时间：{day.arrivedAt} · 入库：
                            {day.rowsProcessed.toLocaleString()} 条
                          </div>
                          {day.note && (
                            <div className='mt-0.5 max-w-[240px] text-amber-300'>
                              {day.note}
                            </div>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                </div>
              </TooltipProvider>
            </section>

            <Separator />

            {/* 2. 最近运行明细表 */}
            <section className='space-y-3'>
              <div className='flex items-center justify-between'>
                <h3 className='text-sm font-semibold'>最近运行明细表</h3>
                <span className='text-xs text-muted-foreground'>
                  按账单日期倒序展示近 14 次拉取记录
                </span>
              </div>

              <div className='overflow-x-auto rounded-lg border'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>账单日期</TableHead>
                      <TableHead>拉取时间</TableHead>
                      <TableHead className='text-right'>入库条数</TableHead>
                      <TableHead className='text-right'>耗时</TableHead>
                      <TableHead>状态</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentRuns.map((run) => (
                      <TableRow
                        key={run.fullDate}
                        className={
                          run.status === 'Failed'
                            ? 'bg-rose-500/5 hover:bg-rose-500/10'
                            : undefined
                        }
                      >
                        <TableCell className='font-mono text-xs tabular-nums'>
                          {run.fullDate}
                          {run.note && (
                            <div className='mt-0.5 max-w-[260px] font-sans text-[11px] text-muted-foreground'>
                              {run.note}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className='font-mono text-xs tabular-nums'>
                          {run.arrivedAt}
                        </TableCell>
                        <TableCell className='text-right text-xs tabular-nums'>
                          {run.rowsProcessed > 0
                            ? run.rowsProcessed.toLocaleString()
                            : '-'}
                        </TableCell>
                        <TableCell className='text-right text-xs tabular-nums'>
                          {run.duration}
                        </TableCell>
                        <TableCell>{renderRunBadge(run.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
          </div>
        </div>

        <SheetFooter className='border-t px-6 py-4'>
          <div className='flex w-full flex-wrap items-center justify-between gap-2'>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              关闭
            </Button>
            <div className='flex flex-wrap items-center gap-2'>
              <Button
                variant='outline'
                className='gap-1.5'
                onClick={() => {
                  onOpenChange(false)
                  onOpenBackfill()
                }}
              >
                <History className='h-4 w-4' />
                回补历史数据
              </Button>
              {job.hasAiDiagnosis && (
                <Button
                  variant={isWayfairPatched ? 'outline' : 'destructive'}
                  className='gap-1.5'
                  onClick={() => {
                    onOpenChange(false)
                    onOpenAiDiagnose()
                  }}
                >
                  <Sparkles className='h-4 w-4' />
                  {isWayfairPatched ? '查看 AI 诊断报告' : 'AI Check 诊断'}
                </Button>
              )}
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
