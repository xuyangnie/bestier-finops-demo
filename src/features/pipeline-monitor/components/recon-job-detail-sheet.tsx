import {
  AlertTriangle,
  Clock,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ReconJob } from '../data'

interface ReconJobDetailSheetProps {
  job: ReconJob | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onRerun: (job: ReconJob) => void
  onNavigateUpstream: () => void
}

export function ReconJobDetailSheet({
  job,
  open,
  onOpenChange,
  onRerun,
  onNavigateUpstream,
}: ReconJobDetailSheetProps) {
  if (!job) return null

  const renderStatus = (status: ReconJob['status']) => {
    switch (status) {
      case 'Blocked':
        return (
          <span className='inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400'>
            <span className='h-1.5 w-1.5 rounded-full bg-rose-500' />
            上游阻断
          </span>
        )
      case 'Warning':
        return (
          <span className='inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400'>
            <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
            存在差异
          </span>
        )
      case 'Success':
        return (
          <span className='inline-flex items-center gap-1.5 text-xs text-foreground'>
            <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
            已完成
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
              <span className='rounded bg-muted px-1.5 py-0.5'>
                {job.channel}
              </span>
              <span>{job.cycle}</span>
              <span>·</span>
              {renderStatus(job.status)}
            </div>
            <div className='flex items-center gap-2'>
              {job.status === 'Blocked' && (
                <Button
                  variant='outline'
                  size='sm'
                  className='h-7 gap-1.5 text-xs'
                  onClick={() => {
                    onOpenChange(false)
                    onNavigateUpstream()
                  }}
                >
                  <ExternalLink className='h-3.5 w-3.5' />
                  查看上游阻断
                </Button>
              )}
              <Button
                size='sm'
                className='h-7 gap-1.5 text-xs'
                onClick={() => onRerun(job)}
              >
                <RotateCcw className='h-3.5 w-3.5' />
                重新执行对账
              </Button>
            </div>
          </div>
          <SheetTitle className='mt-1 font-mono text-base'>
            {job.name}
          </SheetTitle>
          <SheetDescription className='text-xs'>
            {job.label} · 最近运行：{job.lastRunAt}
          </SheetDescription>
        </SheetHeader>

        <Tabs
          defaultValue='diagnosis'
          className='flex flex-1 flex-col overflow-hidden'
        >
          <div className='border-b px-6 pt-2'>
            <TabsList className='h-9 bg-transparent p-0'>
              <TabsTrigger
                value='diagnosis'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                排障摘要与门禁
              </TabsTrigger>
              <TabsTrigger
                value='schedule'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                调度配置与执行指标
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value='diagnosis'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-4'>
              {job.blockedBy && (
                <div className='flex items-start gap-2.5 rounded-lg border border-l-2 border-l-rose-500 bg-card p-4'>
                  <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-rose-500' />
                  <div className='space-y-1'>
                    <div className='text-sm font-semibold text-rose-600 dark:text-rose-400'>
                      上游依赖阻断
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      阻断源任务：
                      <span className='font-mono font-medium text-foreground'>
                        {job.blockedBy}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              <div className='rounded-lg border p-4'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-1.5 text-xs font-semibold'>
                    <ShieldCheck className='h-3.5 w-3.5 text-muted-foreground' />
                    前置完整性门禁结果
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      job.gateStatus === '通过'
                        ? 'text-muted-foreground'
                        : job.gateStatus === '部分拦截'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        job.gateStatus === '通过'
                          ? 'bg-emerald-500'
                          : job.gateStatus === '部分拦截'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      }`}
                    />
                    {job.gateStatus}
                  </span>
                </div>
                <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                  {job.gateDetail}
                </p>
              </div>

              <div className='rounded-lg border p-4'>
                <div className='text-xs font-semibold'>任务描述与排障摘要</div>
                <p className='mt-1.5 text-sm leading-relaxed text-foreground'>
                  {job.summary}
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value='schedule'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='grid gap-3 sm:grid-cols-2'>
              <div className='rounded-lg border bg-muted/20 p-3.5'>
                <div className='text-xs text-muted-foreground'>调度频率</div>
                <div className='mt-1.5 text-sm font-medium tabular-nums'>
                  {job.schedule}
                </div>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3.5'>
                <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                  <Clock className='h-3.5 w-3.5' />
                  最近运行时间与耗时
                </div>
                <div className='mt-1.5 text-sm font-medium tabular-nums'>
                  {job.lastRunAt}
                  <span className='ml-2 text-xs text-muted-foreground'>
                    ({job.duration})
                  </span>
                </div>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3.5'>
                <div className='text-xs text-muted-foreground'>成功匹配笔数</div>
                <div className='mt-1.5 text-lg font-semibold tabular-nums'>
                  {job.matchedCount.toLocaleString()}
                </div>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3.5'>
                <div className='text-xs text-muted-foreground'>检出异常笔数</div>
                <div
                  className={`mt-1.5 text-lg font-semibold tabular-nums ${
                    job.exceptionCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-foreground'
                  }`}
                >
                  {job.exceptionCount.toLocaleString()}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
