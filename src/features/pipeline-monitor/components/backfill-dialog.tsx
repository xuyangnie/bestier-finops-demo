import { useState } from 'react'
import { History, Lock, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

export interface BackfillPayload {
  period: string
  channel: string
  strategy: 'upsert' | 'delete_insert'
  idempotentLock: boolean
  reason: string
}

interface BackfillDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: BackfillPayload) => void
}

export function BackfillDialog({
  open,
  onOpenChange,
  onSubmit,
}: BackfillDialogProps) {
  const [period, setPeriod] = useState('2026-02')
  const [channel, setChannel] = useState('DSV')
  const [strategy, setStrategy] = useState<'upsert' | 'delete_insert'>('upsert')
  const [idempotentLock, setIdempotentLock] = useState(true)
  const [reason, setReason] = useState(
    'Wayfair DSV 破损折让字段补丁生效后，按账期幂等重算 2026-02 利润宽表'
  )

  const handleConfirm = () => {
    onSubmit({
      period,
      channel,
      strategy,
      idempotentLock,
      reason: reason.trim() || '常规账期数据校正与重算',
    })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
      >
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <SheetTitle className='flex items-center gap-2'>
            <History className='h-4 w-4 text-primary' />
            按账期触发幂等历史回补
          </SheetTitle>
          <SheetDescription>
            选择目标统计账期、渠道模式与幂等写入策略，避免重跑导致业财宽表重复记账。
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          <div className='grid gap-4'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='backfill-period'>目标账期</Label>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger id='backfill-period' className='w-full'>
                    <SelectValue placeholder='选择账期' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='2026-02'>
                      2026-02（当前统计账期）
                    </SelectItem>
                    <SelectItem value='2026-01'>
                      2026-01（跨月退款追溯）
                    </SelectItem>
                    <SelectItem value='2025-12'>2025-12（历史结账期）</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='backfill-channel'>渠道模式</Label>
                <Select value={channel} onValueChange={setChannel}>
                  <SelectTrigger id='backfill-channel' className='w-full'>
                    <SelectValue placeholder='选择渠道' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='全渠道'>全渠道（3P/DSV/DI/DTC）</SelectItem>
                    <SelectItem value='3P'>3P（Amazon / Walmart US）</SelectItem>
                    <SelectItem value='DSV'>DSV（Wayfair / Home Depot）</SelectItem>
                    <SelectItem value='DI'>DI（Walmart DI Vendor）</SelectItem>
                    <SelectItem value='DTC'>DTC（Shopify + Google Ads）</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='backfill-strategy'>幂等回补策略</Label>
              <Select
                value={strategy}
                onValueChange={(v) =>
                  setStrategy(v as 'upsert' | 'delete_insert')
                }
              >
                <SelectTrigger id='backfill-strategy' className='w-full'>
                  <SelectValue placeholder='选择回补策略' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='upsert'>
                    Upsert（按业务主键 ON CONFLICT 幂等覆盖）
                  </SelectItem>
                  <SelectItem value='delete_insert'>
                    事务内先删后插（BEGIN → DELETE BY PERIOD → INSERT → COMMIT）
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='flex items-center justify-between rounded-lg border bg-muted/30 p-3'>
              <div className='space-y-0.5'>
                <div className='flex items-center gap-1.5 text-sm font-medium'>
                  <Lock className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                  开启分布式账期幂等保护锁
                  <Badge
                    variant='outline'
                    className='border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400'
                  >
                    推荐
                  </Badge>
                </div>
                <p className='text-xs text-muted-foreground'>
                  防止同一账期并发重算，自动校验目标分区与行数波动阈值
                </p>
              </div>
              <Switch
                checked={idempotentLock}
                onCheckedChange={setIdempotentLock}
                aria-label='开启分布式账期幂等保护锁'
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='backfill-reason'>变更审计备注</Label>
              <Textarea
                id='backfill-reason'
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder='请输入本次历史回补原因（将写入运维审计日志）'
              />
            </div>
          </div>
        </div>

        <SheetFooter className='border-t px-6 py-4'>
          <div className='flex w-full items-center justify-end gap-2'>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button onClick={handleConfirm} className='gap-1.5'>
              <ShieldCheck className='h-4 w-4' />
              确认触发幂等回补
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
