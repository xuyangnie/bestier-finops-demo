import {
  AlertTriangle,
  Clock,
  Code2,
  FileCheck2,
  History,
  RotateCcw,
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
import type { DownstreamPushJob } from '../data'

interface DownstreamDetailSheetProps {
  job: DownstreamPushJob | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onRepush: (job: DownstreamPushJob) => void
}

export function DownstreamDetailSheet({
  job,
  open,
  onOpenChange,
  onRepush,
}: DownstreamDetailSheetProps) {
  if (!job) return null

  const renderStatus = (status: DownstreamPushJob['status']) => {
    switch (status) {
      case 'Success':
        return (
          <span className='inline-flex items-center gap-1.5 text-xs text-foreground'>
            <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
            推送成功
          </span>
        )
      case 'Blocked':
        return (
          <span className='inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400'>
            <span className='h-1.5 w-1.5 rounded-full bg-rose-500' />
            门禁拦截
          </span>
        )
      case 'Pending':
        return (
          <span className='inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400'>
            <span className='h-1.5 w-1.5 rounded-full bg-amber-500' />
            待核到账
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
                {job.category}
              </span>
              <span>{job.targetSystem}</span>
              <span>·</span>
              {renderStatus(job.status)}
            </div>
            <Button
              size='sm'
              onClick={() => onRepush(job)}
              className='h-7 gap-1.5 text-xs'
            >
              <RotateCcw className='h-3.5 w-3.5' />
              重新推送
            </Button>
          </div>
          <SheetTitle className='mt-1 font-mono text-base'>
            {job.name}
          </SheetTitle>
          <SheetDescription className='text-xs'>
            {job.label} · 账期：{job.period} · 渠道：{job.channel}
          </SheetDescription>
        </SheetHeader>

        <Tabs
          defaultValue='batch'
          className='flex flex-1 flex-col overflow-hidden'
        >
          <div className='border-b px-6 pt-2'>
            <TabsList className='h-9 bg-transparent p-0'>
              <TabsTrigger
                value='batch'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                推送批次与历史
              </TabsTrigger>
              <TabsTrigger
                value='payload'
                className='rounded-none border-b-2 border-transparent px-3 pb-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                异常诊断与报文
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value='batch'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-5'>
              {/* 回执凭证号与推送耗时 */}
              <div className='grid gap-3 sm:grid-cols-2'>
                <div className='rounded-lg border bg-muted/20 p-3.5'>
                  <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                    <FileCheck2 className='h-3.5 w-3.5' />
                    ERP / 下游回执编号
                  </div>
                  <div className='mt-1.5 font-mono text-sm font-semibold tabular-nums'>
                    {job.receiptId ?? '未生成（门禁拦截中）'}
                  </div>
                </div>
                <div className='rounded-lg border bg-muted/20 p-3.5'>
                  <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                    <Clock className='h-3.5 w-3.5' />
                    最近推送时间与耗时
                  </div>
                  <div className='mt-1.5 text-sm font-medium tabular-nums'>
                    {job.lastPushAt}
                    <span className='ml-2 text-xs text-muted-foreground'>
                      ({job.duration})
                    </span>
                  </div>
                </div>
              </div>

              <div className='rounded-lg border p-3.5 text-xs leading-relaxed text-muted-foreground'>
                <span className='font-medium text-foreground'>任务说明：</span>
                {job.summary}
              </div>

              {/* 重试与推送历史 */}
              <section className='space-y-2.5'>
                <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                  <History className='h-4 w-4 text-muted-foreground' />
                  推送与重试历史
                </h3>
                <div className='overflow-x-auto rounded-lg border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>时间</TableHead>
                        <TableHead>触发方式</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>结果回执</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {job.retryHistory.map((item) => (
                        <TableRow
                          key={item.id}
                          className={
                            item.status !== 'Success'
                              ? 'border-l-2 border-l-rose-500'
                              : undefined
                          }
                        >
                          <TableCell
                            className={`font-mono text-xs whitespace-nowrap tabular-nums ${
                              item.status !== 'Success'
                                ? 'border-l-2 border-l-rose-500'
                                : ''
                            }`}
                          >
                            {item.timestamp}
                          </TableCell>
                          <TableCell className='text-xs whitespace-nowrap'>
                            {item.trigger}
                          </TableCell>
                          <TableCell className='whitespace-nowrap'>
                            {item.status === 'Success' ? (
                              <span className='inline-flex items-center gap-1.5 text-xs text-muted-foreground'>
                                <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                                成功
                              </span>
                            ) : (
                              <span className='inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400'>
                                <span className='h-1.5 w-1.5 rounded-full bg-rose-500' />
                                门禁拦截
                              </span>
                            )}
                          </TableCell>
                          <TableCell className='text-xs text-muted-foreground'>
                            {item.message}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent
            value='payload'
            className='m-0 flex-1 overflow-y-auto px-6 py-5'
          >
            <div className='space-y-5'>
              {job.gateBlockReason && (
                <div className='flex items-start gap-2.5 rounded-lg border border-l-2 border-l-rose-500 bg-card p-4'>
                  <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-rose-500' />
                  <div className='space-y-1'>
                    <div className='text-sm font-semibold text-rose-600 dark:text-rose-400'>
                      财务对账门禁拦截
                    </div>
                    <p className='text-xs leading-relaxed text-foreground/90'>
                      {job.gateBlockReason}
                    </p>
                    {job.unresolvedExceptions.length > 0 && (
                      <div className='pt-1 text-xs text-muted-foreground'>
                        关联未闭环异常单：
                        <span className='font-mono font-medium text-foreground'>
                          {job.unresolvedExceptions.join('、')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <section className='space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                    <Code2 className='h-4 w-4 text-muted-foreground' />
                    推送报文 Payload 预览（JSON）
                  </h3>
                  <span className='rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground'>
                    application/json
                  </span>
                </div>
                <div className='overflow-x-auto rounded-lg border bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-100'>
                  <pre className='font-mono whitespace-pre-wrap break-all'>
                    {JSON.stringify(job.payloadPreview, null, 2)}
                  </pre>
                </div>
              </section>
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
