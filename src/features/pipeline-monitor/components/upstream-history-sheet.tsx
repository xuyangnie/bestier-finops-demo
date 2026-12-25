import {
  AlertTriangle,
  CalendarDays,
  History,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
        return 'bg-emerald-500/80 hover:bg-emerald-500 border-emerald-600/20'
      case 'Delayed':
        return 'bg-amber-500/80 hover:bg-amber-500 border-amber-600/20'
      case 'Failed':
        return 'bg-rose-500/90 hover:bg-rose-500 border-rose-600/20'
    }
  }

  const renderRunStatus = (status: DailyRunStatus) => {
    switch (status) {
      case 'Success':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500' />
            正常入库
          </span>
        )
      case 'Delayed':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-amber-700 dark:text-amber-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500' />
            延迟到达
          </span>
        )
      case 'Failed':
        return (
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-rose-600 dark:text-rose-400'>
            <span className='h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500' />
            拉取失败
          </span>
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
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
              <span className='rounded bg-muted px-1.5 py-0.5'>{job.domain}</span>
              <span>{job.sourceSystem}</span>
              <span>·</span>
              {job.status === 'Failed' ? (
                <span className='inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400'>
                  <span className='h-1.5 w-1.5 rounded-full bg-rose-500' />
                  失败
                </span>
              ) : (
                <span className='inline-flex items-center gap-1.5 text-foreground'>
                  <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                  正常
                </span>
              )}
            </div>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                className='h-7 gap-1.5 text-xs'
                onClick={() => {
                  onOpenChange(false)
                  onOpenBackfill()
                }}
              >
                <History className='h-3.5 w-3.5' />
                回补历史数据
              </Button>
              {job.hasAiDiagnosis && (
                <Button
                  size='sm'
                  variant={isWayfairPatched ? 'outline' : 'destructive'}
                  className='h-7 gap-1.5 text-xs'
                  onClick={() => {
                    onOpenChange(false)
                    onOpenAiDiagnose()
                  }}
                >
                  <Sparkles className='h-3.5 w-3.5' />
                  {isWayfairPatched ? '查看 AI 诊断报告' : 'AI Check 诊断'}
                </Button>
              )}
            </div>
          </div>
          <SheetTitle className='mt-1 font-mono text-base'>
            {job.name}
          </SheetTitle>
          <SheetDescription className='text-xs'>
            {job.label} · 调度频次：{job.schedule} · 最近执行：{job.lastRunAt}
          </SheetDescription>
        </SheetHeader>

        <Tabs defaultValue='history' className='flex flex-1 flex-col overflow-hidden'>
          <div className='border-b px-6 pt-2'>
            <TabsList className='h-9 bg-transparent p-0'>
              <TabsTrigger
                value='history'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                运行历史（近 14 天）
              </TabsTrigger>
              <TabsTrigger
                value='config'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                同步配置与异常摘要
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value='history'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-6'>
              {job.errorBrief && (
                <div className='flex items-start gap-2.5 rounded-lg border border-l-2 border-l-rose-500 bg-card p-3.5 text-xs'>
                  <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-rose-500' />
                  <div className='space-y-1'>
                    <div className='font-semibold text-rose-600 dark:text-rose-400'>
                      最新异常摘要
                    </div>
                    <div className='font-mono text-foreground break-all'>
                      {job.errorBrief}
                    </div>
                  </div>
                </div>
              )}

              {/* 1. 近 14 天每日拉取状态条 */}
              <section className='space-y-3'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                    <CalendarDays className='h-4 w-4 text-muted-foreground' />
                    近 14 天每日拉取状态
                  </h3>
                  <div className='flex items-center gap-3 text-[11px] text-muted-foreground'>
                    <span className='inline-flex items-center gap-1'>
                      <span className='h-2 w-2 rounded-xs bg-emerald-500' />
                      正常
                    </span>
                    <span className='inline-flex items-center gap-1'>
                      <span className='h-2 w-2 rounded-xs bg-amber-500' />
                      延迟
                    </span>
                    <span className='inline-flex items-center gap-1'>
                      <span className='h-2 w-2 rounded-xs bg-rose-500' />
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
                        <TableHead className='text-right'>同步行数</TableHead>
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
                              ? 'border-l-2 border-l-rose-500 hover:bg-muted/40'
                              : 'hover:bg-muted/40'
                          }
                        >
                          <TableCell
                            className={`font-mono text-xs tabular-nums ${
                              run.status === 'Failed'
                                ? 'border-l-2 border-l-rose-500'
                                : ''
                            }`}
                          >
                            {run.fullDate}
                            {run.note && (
                              <div className='mt-0.5 max-w-[300px] font-sans text-[11px] text-muted-foreground'>
                                {run.note}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className='font-mono text-xs whitespace-nowrap tabular-nums'>
                            {run.arrivedAt}
                          </TableCell>
                          <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                            {run.rowsProcessed > 0
                              ? run.rowsProcessed.toLocaleString()
                              : '-'}
                          </TableCell>
                          <TableCell className='text-right text-xs whitespace-nowrap tabular-nums'>
                            {run.duration}
                          </TableCell>
                          <TableCell>{renderRunStatus(run.status)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent
            value='config'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-4'>
              <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                <div className='rounded-lg border p-3.5'>
                  <div className='text-xs text-muted-foreground'>上游系统</div>
                  <div className='mt-1 text-sm font-medium'>
                    {job.sourceSystem}
                  </div>
                </div>
                <div className='rounded-lg border p-3.5'>
                  <div className='text-xs text-muted-foreground'>上游源域 / 渠道</div>
                  <div className='mt-1 text-sm font-medium'>
                    {job.domain} · {job.channel}
                  </div>
                </div>
                <div className='rounded-lg border p-3.5'>
                  <div className='text-xs text-muted-foreground'>最近耗时</div>
                  <div className='mt-1 text-sm font-medium tabular-nums'>
                    {job.duration}
                  </div>
                </div>
              </div>

              <div className='rounded-lg border p-4'>
                <div className='text-xs font-medium text-muted-foreground'>
                  任务描述
                </div>
                <p className='mt-1.5 text-sm leading-relaxed text-foreground'>
                  {job.summary}
                </p>
              </div>

              {job.errorBrief && (
                <div className='rounded-lg border border-l-2 border-l-rose-500 p-4'>
                  <div className='text-xs font-medium text-rose-600 dark:text-rose-400'>
                    异常报错信息
                  </div>
                  <p className='mt-1.5 font-mono text-xs leading-relaxed text-foreground break-all'>
                    {job.errorBrief}
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
