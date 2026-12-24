import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  FileCheck2,
  History,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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

  const renderStatusBadge = (status: DownstreamPushJob['status']) => {
    switch (status) {
      case 'Success':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          >
            <CheckCircle2 className='h-3 w-3' />
            推送成功
          </Badge>
        )
      case 'Blocked':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
          >
            <ShieldAlert className='h-3 w-3' />
            门禁拦截
          </Badge>
        )
      case 'Pending':
        return (
          <Badge
            variant='outline'
            className='gap-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          >
            <Clock className='h-3 w-3' />
            待核到账/门禁拦截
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
            <Badge variant='secondary'>{job.category}</Badge>
            <Badge variant='outline'>{job.targetSystem}</Badge>
            {renderStatusBadge(job.status)}
          </div>
          <SheetTitle className='mt-1 font-mono text-base'>
            {job.name}
          </SheetTitle>
          <SheetDescription className='text-xs'>
            {job.label} · 账期：{job.period} · 渠道：{job.channel}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          <div className='space-y-6'>
            {/* 1. 回执凭证号与门禁状态 */}
            <div className='grid gap-3 sm:grid-cols-2'>
              <div className='rounded-lg border bg-muted/20 p-3.5'>
                <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                  <FileCheck2 className='h-3.5 w-3.5 text-primary' />
                  ERP / 下游回执编号
                </div>
                <div className='mt-1.5 font-mono text-sm font-semibold tabular-nums'>
                  {job.receiptId ?? '未生成（门禁拦截中）'}
                </div>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3.5'>
                <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                  <Clock className='h-3.5 w-3.5 text-primary' />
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

            {job.gateBlockReason && (
              <Alert className='border-rose-500/30 bg-rose-500/5'>
                <AlertTriangle className='h-4 w-4 text-rose-600 dark:text-rose-400' />
                <AlertTitle className='text-sm font-semibold text-rose-700 dark:text-rose-400'>
                  财务对账门禁拦截
                </AlertTitle>
                <AlertDescription className='mt-1 text-xs leading-relaxed text-foreground/90'>
                  {job.gateBlockReason}
                </AlertDescription>
              </Alert>
            )}

            {/* 2. 推送 Payload JSON 预览 */}
            <section className='space-y-2.5'>
              <div className='flex items-center justify-between'>
                <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                  <Code2 className='h-4 w-4 text-primary' />
                  推送报文 Payload 预览（JSON）
                </h3>
                <Badge variant='outline' className='font-mono text-[11px]'>
                  application/json
                </Badge>
              </div>
              <div className='overflow-x-auto rounded-lg border bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-100'>
                <pre className='font-mono whitespace-pre-wrap break-all'>
                  {JSON.stringify(job.payloadPreview, null, 2)}
                </pre>
              </div>
            </section>

            <Separator />

            {/* 3. 重试与推送历史 */}
            <section className='space-y-2.5'>
              <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
                <History className='h-4 w-4 text-primary' />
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
                      <TableRow key={item.id}>
                        <TableCell className='font-mono text-xs whitespace-nowrap tabular-nums'>
                          {item.timestamp}
                        </TableCell>
                        <TableCell className='text-xs whitespace-nowrap'>
                          {item.trigger}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant='outline'
                            className={
                              item.status === 'Success'
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                            }
                          >
                            {item.status === 'Success' ? '成功' : '门禁拦截'}
                          </Badge>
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
        </div>

        <SheetFooter className='border-t px-6 py-4'>
          <div className='flex w-full items-center justify-between gap-2'>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              关闭
            </Button>
            <Button onClick={() => onRepush(job)} className='gap-1.5'>
              <RotateCcw className='h-4 w-4' />
              重新推送
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
