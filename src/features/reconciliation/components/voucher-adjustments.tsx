import { useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  GitCommitHorizontal,
  Info,
  MoreHorizontal,
  Scale,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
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
import { StatusDot, type StatusDotTone } from '@/components/ui/status-dot'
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
import { formatUsd } from '../utils'
import {
  type AdjustmentCase,
  type VoucherEntryLine,
} from '../voucher-center-data'

export interface VoucherAdjustmentsProps {
  adjustments: AdjustmentCase[]
  onApproveAndCreateDraft: (adj: AdjustmentCase) => void
  onJumpToVoucher: (voucherNo: string) => void
}

type CategoryFilter = 'ALL' | AdjustmentCase['category']

type ColumnKey =
  | 'reason'
  | 'proposedAction'
  | 'amount'
  | 'targetPeriod'
  | 'status'
  | 'category'
  | 'originalPeriod'
  | 'direction'
  | 'owner'

const COLUMN_LABELS: Record<ColumnKey, string> = {
  reason: '调整原因',
  proposedAction: '拟处理方式',
  amount: '变动金额',
  targetPeriod: '目标期间',
  status: '处理进度',
  category: '调整类型',
  originalPeriod: '原期间',
  direction: '金额方向',
  owner: '责任人',
}

function getStatusTone(status: AdjustmentCase['status']): StatusDotTone {
  switch (status) {
    case '待审批':
      return 'danger'
    case '待制证':
    case '待核实':
    case '待退平台':
      return 'warning'
    case '待补款':
      return 'info'
    case '已关闭':
      return 'success'
  }
}

function EntryLinesTable({
  entries,
  emptyText = '暂无分录明细',
}: {
  entries: VoucherEntryLine[]
  emptyText?: string
}) {
  if (entries.length === 0) {
    return (
      <div className='rounded-md border border-dashed px-4 py-6 text-center text-xs text-muted-foreground'>
        {emptyText}
      </div>
    )
  }

  const totalDebit = entries.reduce((sum, line) => sum + line.debitUsd, 0)
  const totalCredit = entries.reduce((sum, line) => sum + line.creditUsd, 0)

  return (
    <div className='overflow-x-auto rounded-md border'>
      <Table>
        <TableHeader>
          <TableRow className='bg-muted/40 hover:bg-muted/40'>
            <TableHead className='whitespace-nowrap text-xs'>摘要</TableHead>
            <TableHead className='whitespace-nowrap text-xs'>科目</TableHead>
            <TableHead className='whitespace-nowrap text-xs'>辅助核算</TableHead>
            <TableHead className='whitespace-nowrap text-right text-xs'>
              借方 (USD)
            </TableHead>
            <TableHead className='whitespace-nowrap text-right text-xs'>
              贷方 (USD)
            </TableHead>
            <TableHead className='whitespace-nowrap text-xs'>依据说明</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((line) => (
            <TableRow key={line.id}>
              <TableCell className='max-w-[200px] text-xs font-medium'>
                {line.summary}
              </TableCell>
              <TableCell className='whitespace-nowrap text-xs'>
                <span className='font-mono text-muted-foreground'>
                  {line.accountCode}
                </span>{' '}
                <span>{line.accountName}</span>
              </TableCell>
              <TableCell className='max-w-[180px] text-xs text-muted-foreground'>
                {line.auxiliary}
              </TableCell>
              <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                {line.debitUsd > 0 ? formatUsd(line.debitUsd) : '—'}
              </TableCell>
              <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                {line.creditUsd > 0 ? formatUsd(line.creditUsd) : '—'}
              </TableCell>
              <TableCell className='max-w-[180px] text-xs text-muted-foreground'>
                {line.sourceHint}
              </TableCell>
            </TableRow>
          ))}
          <TableRow className='bg-muted/30 font-medium hover:bg-muted/30'>
            <TableCell colSpan={3} className='text-xs'>
              合计（USD）
            </TableCell>
            <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
              {formatUsd(totalDebit)}
            </TableCell>
            <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
              {formatUsd(totalCredit)}
            </TableCell>
            <TableCell className='text-xs text-muted-foreground'>
              {Math.abs(totalDebit - totalCredit) < 0.005
                ? '借贷平衡'
                : '明细参考'}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

export function VoucherAdjustments({
  adjustments,
  onApproveAndCreateDraft,
  onJumpToVoucher,
}: VoucherAdjustmentsProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [visibleColumns, setVisibleColumns] = useState<
    Record<ColumnKey, boolean>
  >({
    reason: true,
    proposedAction: true,
    amount: true,
    targetPeriod: true,
    status: true,
    category: false,
    originalPeriod: false,
    direction: false,
    owner: false,
  })

  const filteredAdjustments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return adjustments.filter((adj) => {
      if (categoryFilter !== 'ALL' && adj.category !== categoryFilter) {
        return false
      }
      if (!q) return true
      return (
        adj.adjustmentNo.toLowerCase().includes(q) ||
        adj.originalVoucherNo.toLowerCase().includes(q) ||
        (adj.exceptionNo?.toLowerCase().includes(q) ?? false) ||
        adj.reason.toLowerCase().includes(q) ||
        adj.owner.toLowerCase().includes(q)
      )
    })
  }, [adjustments, searchQuery, categoryFilter])

  const selectedAdj = useMemo(
    () => adjustments.find((item) => item.id === selectedId) ?? null,
    [adjustments, selectedId]
  )

  const toggleColumn = (key: ColumnKey) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleJump = (voucherNo: string) => {
    setSelectedId(null)
    onJumpToVoucher(voucherNo)
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className='space-y-4'>
        {/* Top Filter Bar */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-1 flex-wrap items-center gap-2'>
            <div className='relative w-full sm:w-80'>
              <Search className='pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='搜索调整单号 / 原凭证号 / 差异单号 / 原因...'
                className='h-8 pl-8 text-xs'
              />
            </div>

            <Select
              value={categoryFilter}
              onValueChange={(val) => setCategoryFilter(val as CategoryFilter)}
            >
              <SelectTrigger className='h-8 w-[160px] text-xs'>
                <SelectValue placeholder='类型筛选' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>全部类型</SelectItem>
                <SelectItem value='跨期补记'>跨期补记</SelectItem>
                <SelectItem value='重复冲销'>重复冲销</SelectItem>
                <SelectItem value='长款暂收跟踪'>长款暂收跟踪</SelectItem>
                <SelectItem value='短款应收跟踪'>短款应收跟踪</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Right Column Settings */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-8 gap-1.5 text-xs'>
                <MixerHorizontalIcon className='h-3.5 w-3.5' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel className='text-xs'>显示列</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(COLUMN_LABELS) as ColumnKey[]).map((key) => (
                <DropdownMenuCheckboxItem
                  key={key}
                  checked={visibleColumns[key]}
                  onCheckedChange={() => toggleColumn(key)}
                  className='text-xs'
                >
                  {COLUMN_LABELS[key]}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Main 7-Column Default Table (0 horizontal overflow at 1440px, no sticky overlay) */}
        <div className='rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='whitespace-nowrap text-xs'>
                  调整单号 / 原凭证
                </TableHead>
                {visibleColumns.category && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    调整类型
                  </TableHead>
                )}
                {visibleColumns.reason && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    调整原因
                  </TableHead>
                )}
                {visibleColumns.proposedAction && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    拟处理方式
                  </TableHead>
                )}
                {visibleColumns.direction && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    金额方向
                  </TableHead>
                )}
                {visibleColumns.amount && (
                  <TableHead className='whitespace-nowrap text-right text-xs'>
                    变动金额 (USD)
                  </TableHead>
                )}
                {visibleColumns.originalPeriod && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    原期间
                  </TableHead>
                )}
                {visibleColumns.targetPeriod && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    目标期间
                  </TableHead>
                )}
                {visibleColumns.status && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    处理进度
                  </TableHead>
                )}
                {visibleColumns.owner && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    责任人
                  </TableHead>
                )}
                <TableHead className='w-[64px] whitespace-nowrap text-right text-xs'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAdjustments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className='h-24 text-center text-xs text-muted-foreground'
                  >
                    暂无符合条件的调整与差异跟踪记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredAdjustments.map((adj) => {
                  const isReusedDiff = Boolean(adj.exceptionNo)
                  return (
                    <TableRow
                      key={adj.id}
                      className='cursor-pointer hover:bg-muted/50'
                      onClick={() => setSelectedId(adj.id)}
                    >
                      {/* 调整单号 / 原凭证 */}
                      <TableCell className='whitespace-nowrap'>
                        <div className='flex flex-col gap-0.5'>
                          <div className='flex items-center gap-1.5'>
                            <span className='font-mono text-xs font-medium text-foreground'>
                              {adj.adjustmentNo}
                            </span>
                            {isReusedDiff && (
                              <span className='text-[11px] text-muted-foreground'>
                                · 复用差异号
                              </span>
                            )}
                          </div>
                          <div
                            className='flex items-center gap-1 text-[11px] text-muted-foreground'
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span>原凭证</span>
                            <Button
                              variant='link'
                              size='sm'
                              className='h-auto gap-0.5 p-0 font-mono text-[11px] text-muted-foreground hover:text-primary'
                              onClick={() =>
                                onJumpToVoucher(adj.originalVoucherNo)
                              }
                            >
                              {adj.originalVoucherNo}
                              <ArrowUpRight className='h-3 w-3' />
                            </Button>
                          </div>
                        </div>
                      </TableCell>

                      {/* 调整类型（默认收进列设置，纯中性灰文本） */}
                      {visibleColumns.category && (
                        <TableCell className='whitespace-nowrap'>
                          <span className='rounded bg-muted/60 px-1.5 py-0.5 text-xs text-muted-foreground'>
                            {adj.category}
                          </span>
                        </TableCell>
                      )}

                      {/* 调整原因 */}
                      {visibleColumns.reason && (
                        <TableCell>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='max-w-[200px] cursor-default truncate text-xs text-muted-foreground'>
                                {adj.reason}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent
                              side='top'
                              className='max-w-sm space-y-1 text-xs leading-relaxed'
                            >
                              <div>{adj.reason}</div>
                              <div className='text-[11px] text-muted-foreground'>
                                类型：{adj.category} · 责任人：{adj.owner}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}

                      {/* 拟处理方式 */}
                      {visibleColumns.proposedAction && (
                        <TableCell className='whitespace-nowrap text-xs text-foreground'>
                          {adj.proposedAction}
                        </TableCell>
                      )}

                      {/* 金额方向（默认收进列设置） */}
                      {visibleColumns.direction && (
                        <TableCell className='whitespace-nowrap text-xs text-muted-foreground'>
                          {adj.direction}
                        </TableCell>
                      )}

                      {/* 变动金额 */}
                      {visibleColumns.amount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span
                                className={`cursor-default font-mono text-xs font-medium tabular-nums ${
                                  adj.deltaAmountUsd === 0
                                    ? 'text-muted-foreground'
                                    : adj.deltaAmountUsd < 0
                                      ? 'text-destructive'
                                      : 'text-foreground'
                                }`}
                              >
                                {adj.deltaAmountUsd === 0
                                  ? formatUsd(0)
                                  : formatUsd(adj.deltaAmountUsd, true)}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side='top' className='text-xs'>
                              {adj.direction}（独立分向追踪，不与反向差异抵消）
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}

                      {/* 原期间（默认收进列设置） */}
                      {visibleColumns.originalPeriod && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {adj.originalPeriod}
                          {adj.originalPeriodStatus === '关闭' && (
                            <span className='ml-1 font-sans text-[11px] text-muted-foreground'>
                              (已关账)
                            </span>
                          )}
                        </TableCell>
                      )}

                      {/* 目标期间 */}
                      {visibleColumns.targetPeriod && (
                        <TableCell className='whitespace-nowrap'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='cursor-default font-mono text-xs text-foreground'>
                                {adj.targetPeriod}
                                {adj.originalPeriodStatus === '关闭' && (
                                  <span className='ml-1.5 font-sans text-[11px] text-muted-foreground'>
                                    · 已关账跨期
                                  </span>
                                )}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side='top' className='text-xs'>
                              原期间 {adj.originalPeriod}（
                              {adj.originalPeriodStatus}）→ 目标期间{' '}
                              {adj.targetPeriod}
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}

                      {/* 处理进度 */}
                      {visibleColumns.status && (
                        <TableCell className='whitespace-nowrap'>
                          <StatusDot
                            tone={getStatusTone(adj.status)}
                            label={adj.status}
                          />
                        </TableCell>
                      )}

                      {/* 责任人 */}
                      {visibleColumns.owner && (
                        <TableCell className='whitespace-nowrap text-xs text-muted-foreground'>
                          {adj.owner}
                        </TableCell>
                      )}

                      {/* 操作 */}
                      <TableCell
                        className='w-[64px] whitespace-nowrap text-right'
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant='ghost'
                              size='icon'
                              className='h-7 w-7'
                              aria-label='更多操作'
                            >
                              <MoreHorizontal className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-52'>
                            <DropdownMenuItem
                              className='gap-2 text-xs'
                              onClick={() => setSelectedId(adj.id)}
                            >
                              <Eye className='h-3.5 w-3.5 text-muted-foreground' />
                              查看详情与分录
                            </DropdownMenuItem>
                            {adj.status === '待审批' && (
                              <DropdownMenuItem
                                className='gap-2 text-xs'
                                onClick={() => onApproveAndCreateDraft(adj)}
                              >
                                <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                                审批通过并生成更正草稿
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className='gap-2 text-xs'
                              onClick={() =>
                                onJumpToVoucher(adj.originalVoucherNo)
                              }
                            >
                              <ArrowUpRight className='h-3.5 w-3.5 text-muted-foreground' />
                              前往原凭证（{adj.originalVoucherNo}）
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* 75vw Right Detail Drawer */}
        <Sheet
          open={Boolean(selectedAdj)}
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        >
          <SheetContent side='right' size='l2'>
            {selectedAdj && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2.5'>
                    <SheetTitle className='font-mono text-base'>
                      {selectedAdj.adjustmentNo}
                    </SheetTitle>
                    <StatusDot
                      tone={getStatusTone(selectedAdj.status)}
                      label={selectedAdj.status}
                    />
                    <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                      {selectedAdj.category}
                    </span>
                    <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                      {selectedAdj.direction}
                    </span>
                  </div>
                  <SheetDescription className='mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'>
                    <span>渠道：{selectedAdj.channel}</span>
                    <span>责任人：{selectedAdj.owner}</span>
                    <span>
                      期间：{selectedAdj.originalPeriod}（
                      {selectedAdj.originalPeriodStatus}）→{' '}
                      {selectedAdj.targetPeriod}
                    </span>
                    <span className='font-mono'>
                      原凭证：{selectedAdj.originalVoucherNo}
                    </span>
                  </SheetDescription>
                </SheetHeader>

                <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
                  {/* Closed Original Period Banner */}
                  {selectedAdj.originalPeriodStatus === '关闭' && (
                    <div className='flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-900 dark:text-amber-200'>
                      <ShieldAlert className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
                      <div className='text-xs leading-relaxed font-medium'>
                        原期间 {selectedAdj.originalPeriod}{' '}
                        已关闭：保留历史凭证不覆盖，经财务审批后在目标期间{' '}
                        {selectedAdj.targetPeriod} 生成补记/更正凭证。
                      </div>
                    </div>
                  )}

                  {/* Category 1: 跨期补记视图 */}
                  {selectedAdj.category === '跨期补记' && (
                    <div className='space-y-4'>
                      <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                        <div className='rounded-lg border bg-card p-3.5'>
                          <div className='text-xs text-muted-foreground'>
                            原金额（{selectedAdj.originalPeriod} 已记账）
                          </div>
                          <div className='mt-1 font-mono text-lg font-semibold tabular-nums'>
                            {formatUsd(selectedAdj.originalAmountUsd)}
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3.5'>
                          <div className='text-xs text-muted-foreground'>
                            修订金额（新账单依据）
                          </div>
                          <div className='mt-1 font-mono text-lg font-semibold tabular-nums'>
                            {formatUsd(selectedAdj.revisedAmountUsd)}
                          </div>
                        </div>
                        <div className='rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5'>
                          <div className='flex items-center justify-between text-xs text-amber-700 dark:text-amber-300'>
                            <span>本期补记差额</span>
                            <span className='rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground'>
                              {selectedAdj.direction}
                            </span>
                          </div>
                          <div className='mt-1 font-mono text-lg font-semibold text-amber-700 tabular-nums dark:text-amber-300'>
                            {formatUsd(selectedAdj.deltaAmountUsd, true)}
                          </div>
                        </div>
                      </div>

                      <div className='space-y-2'>
                        <div className='flex items-center gap-1.5 text-xs font-semibold'>
                          <FileCheck2 className='h-4 w-4 text-primary' />
                          拟生成的补记分录（目标期间 {selectedAdj.targetPeriod}）
                        </div>
                        <EntryLinesTable entries={selectedAdj.proposedEntries} />
                      </div>

                      <div className='space-y-2'>
                        <div className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
                          <FileText className='h-3.5 w-3.5' />
                          原凭证已记账分录参考（{selectedAdj.originalVoucherNo}，保留不覆盖）
                        </div>
                        <EntryLinesTable entries={selectedAdj.originalEntries} />
                      </div>
                    </div>
                  )}

                  {/* Category 2: 重复冲销视图 */}
                  {selectedAdj.category === '重复冲销' && (
                    <div className='space-y-4'>
                      <div className='flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-900 dark:text-rose-200'>
                        <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400' />
                        <div className='leading-relaxed'>
                          <span className='font-semibold'>冲销执行说明：</span>
                          保留原重复凭证审计痕迹，通过反向分录对冲；
                          <span className='font-semibold'>
                            冲销的 ERP 执行方式以联调接口为准，演示不调用真实接口。
                          </span>
                        </div>
                      </div>

                      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
                        <div className='space-y-2'>
                          <div className='flex items-center justify-between'>
                            <span className='text-xs font-semibold'>
                              原分录（{selectedAdj.originalVoucherNo}）
                            </span>
                            <span className='rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground'>
                              原金额 {formatUsd(selectedAdj.originalAmountUsd)}
                            </span>
                          </div>
                          <EntryLinesTable entries={selectedAdj.originalEntries} />
                        </div>

                        <div className='space-y-2'>
                          <div className='flex items-center justify-between'>
                            <span className='text-xs font-semibold text-destructive'>
                              反向冲销分录（拟生成草稿）
                            </span>
                            <span className='rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-destructive'>
                              冲销 {formatUsd(selectedAdj.deltaAmountUsd, true)}
                            </span>
                          </div>
                          <EntryLinesTable entries={selectedAdj.proposedEntries} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 3 & 4: 长款/短款差异跟踪视图 */}
                  {(selectedAdj.category === '长款暂收跟踪' ||
                    selectedAdj.category === '短款应收跟踪') && (
                    <div className='space-y-4'>
                      {/* Open Balance & Non-Netting Banner */}
                      <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                        <div className='rounded-lg border bg-card p-3.5'>
                          <div className='text-xs text-muted-foreground'>
                            复用差异编号
                          </div>
                          <div className='mt-1 font-mono text-sm font-semibold'>
                            {selectedAdj.exceptionNo ?? selectedAdj.adjustmentNo}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            全链路复用同一编号，不重复建单
                          </div>
                        </div>

                        <div className='rounded-lg border bg-card p-3.5'>
                          <div className='text-xs text-muted-foreground'>
                            应收 / 实收基准对比
                          </div>
                          <div className='mt-1 font-mono text-sm font-semibold tabular-nums'>
                            {formatUsd(selectedAdj.originalAmountUsd)} /{' '}
                            {formatUsd(selectedAdj.revisedAmountUsd)}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            {selectedAdj.category === '长款暂收跟踪'
                              ? '实收 $10,100 vs 核销应收 $10,000'
                              : '原应收 $10,000 vs 首日实收 $9,900'}
                          </div>
                        </div>

                        <div className='rounded-lg border border-primary/25 bg-primary/5 p-3.5'>
                          <div className='flex items-center justify-between text-xs'>
                            <span className='text-muted-foreground'>当前未清余额</span>
                            <span className='rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground'>
                              {selectedAdj.direction}
                            </span>
                          </div>
                          <div className='mt-1 font-mono text-lg font-semibold tabular-nums'>
                            {formatUsd(Math.abs(selectedAdj.deltaAmountUsd))}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            {selectedAdj.deltaAmountUsd === 0
                              ? '已清账归零，保留全链路凭证'
                              : '独立分向追踪，严禁与反向差异抵消'}
                          </div>
                        </div>
                      </div>

                      {/* Full-chain Timeline */}
                      <div className='rounded-lg border bg-card p-4'>
                        <div className='mb-3 flex items-center gap-1.5 text-xs font-semibold'>
                          <GitCommitHorizontal className='h-4 w-4 text-primary' />
                          差异全链路演进时间轴（{selectedAdj.exceptionNo ?? selectedAdj.adjustmentNo}）
                        </div>
                        <div className='relative space-y-4 pl-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[7px] before:w-px before:bg-border'>
                          {selectedAdj.timeline.map((step, idx) => (
                            <div key={`${step.date}-${idx}`} className='relative'>
                              <span
                                className={`absolute top-1 -left-[18px] h-2.5 w-2.5 rounded-full border-2 border-background ${
                                  idx === selectedAdj.timeline.length - 1
                                    ? 'bg-primary'
                                    : 'bg-muted-foreground/50'
                                }`}
                              />
                              <div className='flex flex-wrap items-center gap-2'>
                                <span className='font-mono text-xs font-semibold text-foreground'>
                                  {step.date}
                                </span>
                                <span className='text-xs font-medium text-foreground'>
                                  {step.stage}
                                </span>
                                {step.voucherNo && (
                                  <Button
                                    variant='outline'
                                    size='sm'
                                    className='h-6 gap-1 px-2 font-mono text-[11px]'
                                    onClick={() => handleJump(step.voucherNo!)}
                                  >
                                    {step.voucherNo}
                                    <ArrowUpRight className='h-3 w-3' />
                                  </Button>
                                )}
                              </div>
                              <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                                {step.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Linked Vouchers */}
                      <div className='rounded-lg border bg-card p-4'>
                        <div className='mb-2.5 flex items-center gap-1.5 text-xs font-semibold'>
                          <Scale className='h-4 w-4 text-primary' />
                          全部关联凭证（共 {selectedAdj.linkedVoucherNos.length} 张）
                        </div>
                        <div className='flex flex-wrap gap-2'>
                          {selectedAdj.linkedVoucherNos.map((vNo) => (
                            <Button
                              key={vNo}
                              variant='secondary'
                              size='sm'
                              className='h-7 gap-1 font-mono text-xs'
                              onClick={() => handleJump(vNo)}
                            >
                              {vNo}
                              <ArrowUpRight className='h-3.5 w-3.5' />
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Approval Requirement & Evidence Summary (All Categories) */}
                  <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
                    <div className='rounded-lg border bg-muted/20 p-3.5'>
                      <div className='mb-1.5 flex items-center gap-1.5 text-xs font-semibold'>
                        <Clock className='h-3.5 w-3.5 text-muted-foreground' />
                        审批要求
                      </div>
                      <p className='text-xs leading-relaxed text-muted-foreground'>
                        {selectedAdj.approvalRequirement}
                      </p>
                    </div>
                    <div className='rounded-lg border bg-muted/20 p-3.5'>
                      <div className='mb-1.5 flex items-center gap-1.5 text-xs font-semibold'>
                        <Info className='h-3.5 w-3.5 text-muted-foreground' />
                        原始依据摘要
                      </div>
                      <p className='text-xs leading-relaxed text-muted-foreground'>
                        {selectedAdj.evidenceSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <SheetFooter className='border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between'>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => setSelectedId(null)}
                  >
                    关闭
                  </Button>
                  <div className='flex items-center gap-2'>
                    {selectedAdj.status === '待审批' ? (
                      <>
                        <Button
                          variant='outline'
                          size='sm'
                          className='gap-1.5'
                          onClick={() =>
                            handleJump(selectedAdj.originalVoucherNo)
                          }
                        >
                          前往原凭证
                          <ArrowUpRight className='h-3.5 w-3.5' />
                        </Button>
                        <Button
                          size='sm'
                          className='gap-1.5'
                          onClick={() => onApproveAndCreateDraft(selectedAdj)}
                        >
                          <CheckCircle2 className='h-4 w-4' />
                          审批通过并生成更正草稿
                        </Button>
                      </>
                    ) : (
                      <Button
                        size='sm'
                        className='gap-1.5'
                        onClick={() =>
                          handleJump(selectedAdj.originalVoucherNo)
                        }
                      >
                        前往原凭证（{selectedAdj.originalVoucherNo}）
                        <ArrowUpRight className='h-3.5 w-3.5' />
                      </Button>
                    )}
                  </div>
                </SheetFooter>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}
