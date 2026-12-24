import { useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  ArrowRight,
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
import { Badge } from '@/components/ui/badge'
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
  | 'category'
  | 'originalVoucherNo'
  | 'period'
  | 'reason'
  | 'proposedAction'
  | 'amount'
  | 'status'
  | 'owner'

const COLUMN_LABELS: Record<ColumnKey, string> = {
  category: '类型',
  originalVoucherNo: '原凭证号',
  period: '原期间 / 目标期间',
  reason: '调整原因',
  proposedAction: '拟处理方式',
  amount: '变动/未清金额',
  status: '处理进度',
  owner: '责任人',
}

function getCategoryBadgeClass(category: AdjustmentCase['category']): string {
  switch (category) {
    case '跨期补记':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '重复冲销':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '长款暂收跟踪':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '短款应收跟踪':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '退款重分类':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
  }
}

function getStatusBadgeClass(status: AdjustmentCase['status']): string {
  switch (status) {
    case '待审批':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '待制证':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '待核实':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '待退平台':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
    case '待补款':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '已关闭':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
  }
}

function getDirectionBadgeClass(direction: AdjustmentCase['direction']): string {
  switch (direction) {
    case '补记费用':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '冲销费用':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '未清暂收（多收）':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '剩余应收（少收）':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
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
    category: true,
    originalVoucherNo: true,
    period: true,
    reason: true,
    proposedAction: false,
    amount: true,
    status: true,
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

        {/* Main Single-Row Atomic Table */}
        <div className='overflow-x-auto rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='whitespace-nowrap text-xs'>
                  单号
                </TableHead>
                {visibleColumns.category && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    类型
                  </TableHead>
                )}
                {visibleColumns.originalVoucherNo && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    原凭证号
                  </TableHead>
                )}
                {visibleColumns.period && (
                  <TableHead className='whitespace-nowrap text-xs'>
                    原期间 / 目标期间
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
                {visibleColumns.amount && (
                  <TableHead className='whitespace-nowrap text-right text-xs'>
                    变动/未清金额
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
                <TableHead className='sticky right-0 w-[56px] whitespace-nowrap bg-card text-right text-xs shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAdjustments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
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
                      className='cursor-pointer'
                      onClick={() => setSelectedId(adj.id)}
                    >
                      {/* 单号（调整单/复用差异号） */}
                      <TableCell className='whitespace-nowrap'>
                        <div className='flex items-center gap-1.5'>
                          <span className='font-mono text-xs font-medium text-foreground'>
                            {adj.adjustmentNo}
                          </span>
                          {isReusedDiff && (
                            <Badge
                              variant='outline'
                              className='border-slate-500/30 bg-slate-500/10 px-1.5 py-0 text-[10px] font-normal text-slate-600 dark:text-slate-300'
                            >
                              复用差异号
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* 类型 */}
                      {visibleColumns.category && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={`text-[11px] font-medium ${getCategoryBadgeClass(adj.category)}`}
                          >
                            {adj.category}
                          </Badge>
                        </TableCell>
                      )}

                      {/* 原凭证号 */}
                      {visibleColumns.originalVoucherNo && (
                        <TableCell
                          className='whitespace-nowrap'
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant='link'
                            size='sm'
                            className='h-auto gap-0.5 p-0 font-mono text-xs'
                            onClick={() => onJumpToVoucher(adj.originalVoucherNo)}
                          >
                            {adj.originalVoucherNo}
                            <ArrowUpRight className='h-3 w-3' />
                          </Button>
                        </TableCell>
                      )}

                      {/* 原期间 / 目标期间 */}
                      {visibleColumns.period && (
                        <TableCell className='whitespace-nowrap'>
                          <div className='flex items-center gap-1.5 font-mono text-xs'>
                            <span
                              className={
                                adj.originalPeriodStatus === '关闭'
                                  ? 'font-medium text-amber-700 dark:text-amber-400'
                                  : 'text-foreground'
                              }
                            >
                              {adj.originalPeriod}
                            </span>
                            {adj.originalPeriodStatus === '关闭' && (
                              <Badge
                                variant='outline'
                                className='border-amber-500/30 bg-amber-500/10 px-1 py-0 text-[10px] text-amber-700 dark:text-amber-300'
                              >
                                已关账
                              </Badge>
                            )}
                            <ArrowRight className='h-3 w-3 text-muted-foreground' />
                            <span>{adj.targetPeriod}</span>
                          </div>
                        </TableCell>
                      )}

                      {/* 调整原因 */}
                      {visibleColumns.reason && (
                        <TableCell>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='max-w-[240px] cursor-default truncate text-xs text-muted-foreground'>
                                {adj.reason}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent
                              side='top'
                              className='max-w-sm text-xs leading-relaxed'
                            >
                              {adj.reason}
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

                      {/* 变动/未清金额（带方向徽标，绝不互相抵消） */}
                      {visibleColumns.amount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <div className='inline-flex items-center justify-end gap-1.5'>
                            <Badge
                              variant='outline'
                              className={`px-1.5 py-0 text-[10px] font-medium ${getDirectionBadgeClass(adj.direction)}`}
                            >
                              {adj.direction}
                            </Badge>
                            <span
                              className={`font-mono text-xs font-medium tabular-nums ${
                                adj.deltaAmountUsd === 0
                                  ? 'text-muted-foreground'
                                  : adj.deltaAmountUsd < 0
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {adj.deltaAmountUsd === 0
                                ? formatUsd(0)
                                : formatUsd(adj.deltaAmountUsd, true)}
                            </span>
                          </div>
                        </TableCell>
                      )}

                      {/* 处理进度 */}
                      {visibleColumns.status && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={`text-[11px] font-medium ${getStatusBadgeClass(adj.status)}`}
                          >
                            {adj.status}
                          </Badge>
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
                        className='sticky right-0 whitespace-nowrap bg-card text-right shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'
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
          <SheetContent className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'>
            {selectedAdj && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <SheetTitle className='font-mono text-base'>
                      {selectedAdj.adjustmentNo}
                    </SheetTitle>
                    <Badge
                      variant='outline'
                      className={`text-xs ${getCategoryBadgeClass(selectedAdj.category)}`}
                    >
                      {selectedAdj.category}
                    </Badge>
                    <Badge
                      variant='outline'
                      className={`text-xs ${getStatusBadgeClass(selectedAdj.status)}`}
                    >
                      {selectedAdj.status}
                    </Badge>
                    <Badge
                      variant='outline'
                      className={`text-xs ${getDirectionBadgeClass(selectedAdj.direction)}`}
                    >
                      {selectedAdj.direction}
                    </Badge>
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
                            <Badge
                              variant='outline'
                              className={`text-[10px] ${getDirectionBadgeClass(selectedAdj.direction)}`}
                            >
                              {selectedAdj.direction}
                            </Badge>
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
                            <Badge variant='outline' className='font-mono text-[10px]'>
                              原金额 {formatUsd(selectedAdj.originalAmountUsd)}
                            </Badge>
                          </div>
                          <EntryLinesTable entries={selectedAdj.originalEntries} />
                        </div>

                        <div className='space-y-2'>
                          <div className='flex items-center justify-between'>
                            <span className='text-xs font-semibold text-rose-700 dark:text-rose-300'>
                              反向冲销分录（拟生成草稿）
                            </span>
                            <Badge
                              variant='outline'
                              className='border-rose-500/30 bg-rose-500/10 font-mono text-[10px] text-rose-700 dark:text-rose-300'
                            >
                              冲销 {formatUsd(selectedAdj.deltaAmountUsd, true)}
                            </Badge>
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
                            <Badge
                              variant='outline'
                              className={`text-[10px] ${getDirectionBadgeClass(selectedAdj.direction)}`}
                            >
                              {selectedAdj.direction}
                            </Badge>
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
