import { useEffect, useMemo, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  GitBranch,
  Landmark,
  Layers,
  MessageSquareWarning,
  MoreHorizontal,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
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
import {
  type BusinessReconRecord,
  type BusinessReconStatus,
  type FundingProgressStatus,
  type FundingReconRecord,
  type FundingReconStatus,
  type ReconLayer,
  type SettlementReconRecord,
  type SettlementReconStatus,
  formatCurrencyAmount,
} from '../three-layer-data'

export interface BaseReconTableProps {
  initialChannelFilter?: string
  initialDiffOnly?: boolean
  onOpenFullChain: (query: string, layer: ReconLayer) => void
}

export interface BusinessReconTableProps extends BaseReconTableProps {
  records: BusinessReconRecord[]
}

export interface SettlementReconTableProps extends BaseReconTableProps {
  records: SettlementReconRecord[]
  onAppealSettlement?: (settlementId: string) => void
}

export interface FundingReconTableProps extends BaseReconTableProps {
  records: FundingReconRecord[]
}

const ALL_CHANNELS = 'ALL'
const ALL_STATUSES = 'ALL'

function getBusinessStatusBadgeClass(status: BusinessReconStatus): string {
  switch (status) {
    case '已对平':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '跨日已平':
      return 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300'
    case '跨日挂账':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '业务单边':
    case '渠道单边':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '金额不符':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
  }
}

function getEventTypeBadgeClass(
  eventType: BusinessReconRecord['eventType']
): string {
  switch (eventType) {
    case '销售':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '退款':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '冲正':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
  }
}

function getSettlementStatusBadgeClass(status: SettlementReconStatus): string {
  switch (status) {
    case '已对平':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '结算差异':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '申诉中':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
    case '待出账':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
    case '缺计算依据':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
  }
}

function getFundingProgressBadgeClass(status: FundingProgressStatus): string {
  switch (status) {
    case '足额到账':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '部分到账':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '在途':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '待打款':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
  }
}

function getFundingReconBadgeClass(status: FundingReconStatus): string {
  switch (status) {
    case '已对平':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '部分到账 · 待核':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '资金短款':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '在途待核':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '待打款':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
    case '孤立流水':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
  }
}

function getDiffTextClass(amount: number | null): string {
  if (amount === null) return 'text-amber-600 dark:text-amber-400'
  if (amount < 0) return 'font-medium text-rose-600 dark:text-rose-400'
  if (amount > 0) return 'font-medium text-emerald-600 dark:text-emerald-400'
  return 'text-muted-foreground'
}

function TruncatedNoteCell({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className='max-w-[180px] cursor-default truncate text-xs text-muted-foreground'>
          {text}
        </div>
      </TooltipTrigger>
      <TooltipContent side='top' className='max-w-xs text-xs leading-relaxed'>
        {text}
      </TooltipContent>
    </Tooltip>
  )
}

function AmountCellText({
  amount,
  currency,
  signed = false,
  highlightDiff = false,
}: {
  amount: number | null
  currency: 'USD' | 'EUR'
  signed?: boolean
  highlightDiff?: boolean
}) {
  if (amount === null) {
    return (
      <span className='text-xs font-medium text-amber-600 dark:text-amber-400'>
        缺记录
      </span>
    )
  }
  return (
    <span
      className={
        highlightDiff
          ? `tabular-nums ${getDiffTextClass(amount)}`
          : 'tabular-nums'
      }
    >
      {formatCurrencyAmount(amount, currency, signed)}
    </span>
  )
}

function notifyDownloadRawBill(fileName: string) {
  toast.info(`正在准备原始账单下载：${fileName}`, {
    description: '演示环境仅提示，不触发真实文件下载。',
  })
}

function notifyExportReconResult(layerLabel: string, refCode: string) {
  toast.success(`已生成${layerLabel}结果导出任务（${refCode}）`, {
    description: '演示环境仅提示，不触发真实文件下载。',
  })
}

/* ============================================================================
 * 1. 业务对账表（交易层：订单销售 / 退款 / 冲正）
 * ========================================================================== */

type BusinessColKey =
  | 'tradeDate'
  | 'orderNo'
  | 'eventType'
  | 'sku'
  | 'platformTxNo'
  | 'qtyPair'
  | 'bizAmount'
  | 'platformAmount'
  | 'diffAmount'
  | 'status'
  | 'note'

const BUSINESS_COL_LABELS: Record<BusinessColKey, string> = {
  tradeDate: '交易日',
  orderNo: '订单号',
  eventType: '类型',
  sku: 'SKU',
  platformTxNo: '平台交易号',
  qtyPair: '双方数量',
  bizAmount: '业务金额',
  platformAmount: '平台金额',
  diffAmount: '差额',
  status: '结果',
  note: '说明',
}

const BUSINESS_STATUS_OPTIONS: BusinessReconStatus[] = [
  '已对平',
  '跨日已平',
  '跨日挂账',
  '业务单边',
  '渠道单边',
  '金额不符',
]

export function BusinessReconTable({
  records,
  initialChannelFilter,
  initialDiffOnly = false,
  onOpenFullChain,
}: BusinessReconTableProps) {
  const [channelFilter, setChannelFilter] = useState<string>(
    initialChannelFilter || ALL_CHANNELS
  )
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES)
  const [diffOnly, setDiffOnly] = useState<boolean>(initialDiffOnly)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [visibleCols, setVisibleCols] = useState<
    Record<BusinessColKey, boolean>
  >({
    tradeDate: true,
    orderNo: true,
    eventType: true,
    sku: false,
    platformTxNo: false,
    qtyPair: true,
    bizAmount: true,
    platformAmount: true,
    diffAmount: true,
    status: true,
    note: false,
  })

  useEffect(() => {
    setChannelFilter(initialChannelFilter || ALL_CHANNELS)
  }, [initialChannelFilter])

  useEffect(() => {
    setDiffOnly(initialDiffOnly)
  }, [initialDiffOnly])

  const channels = useMemo(() => {
    const set = new Set<string>(['Amazon US'])
    for (const r of records) set.add(r.channel)
    return Array.from(set)
  }, [records])

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return records.filter((r) => {
      if (channelFilter !== ALL_CHANNELS && r.channel !== channelFilter) {
        return false
      }
      if (statusFilter !== ALL_STATUSES && r.status !== statusFilter) {
        return false
      }
      if (diffOnly && (r.status === '已对平' || r.status === '跨日已平')) {
        return false
      }
      if (q) {
        const hay = [
          r.orderNo,
          r.platformTxNo ?? '',
          r.sku,
          r.channel,
          r.note,
          r.relatedSettlementId ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [records, channelFilter, statusFilter, diffOnly, searchQuery])

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) ?? null,
    [records, selectedId]
  )

  const toggleCol = (key: BusinessColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className='space-y-3'>
        {/* Filter Bar */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-wrap items-center gap-2'>
            <Select value={channelFilter} onValueChange={setChannelFilter}>
              <SelectTrigger size='sm' className='w-[140px]'>
                <SelectValue placeholder='全部渠道' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CHANNELS}>全部渠道</SelectItem>
                {channels.map((ch) => (
                  <SelectItem key={ch} value={ch}>
                    {ch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger size='sm' className='w-[132px]'>
                <SelectValue placeholder='全部结果' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>全部结果</SelectItem>
                {BUSINESS_STATUS_OPTIONS.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type='button'
              size='sm'
              variant={diffOnly ? 'default' : 'outline'}
              onClick={() => setDiffOnly((prev) => !prev)}
              className='h-8 gap-1.5'
            >
              <Filter className='h-3.5 w-3.5' />
              仅看差异
            </Button>

            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='搜索订单号 / SKU / 交易号...'
                className='h-8 w-[210px] pl-8 text-xs'
              />
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-8 gap-1.5'>
                <MixerHorizontalIcon className='h-3.5 w-3.5' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel>显示列</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(BUSINESS_COL_LABELS) as BusinessColKey[]).map(
                (key) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={() => toggleCol(key)}
                  >
                    {BUSINESS_COL_LABELS[key]}
                  </DropdownMenuCheckboxItem>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Table */}
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                {visibleCols.tradeDate && <TableHead>交易日</TableHead>}
                {visibleCols.orderNo && <TableHead>订单号</TableHead>}
                {visibleCols.eventType && <TableHead>类型</TableHead>}
                {visibleCols.sku && <TableHead>SKU</TableHead>}
                {visibleCols.platformTxNo && <TableHead>平台交易号</TableHead>}
                {visibleCols.qtyPair && (
                  <TableHead className='text-right'>双方数量</TableHead>
                )}
                {visibleCols.bizAmount && (
                  <TableHead className='text-right'>业务金额</TableHead>
                )}
                {visibleCols.platformAmount && (
                  <TableHead className='text-right'>平台金额</TableHead>
                )}
                {visibleCols.diffAmount && (
                  <TableHead className='text-right'>差额</TableHead>
                )}
                {visibleCols.status && <TableHead>结果</TableHead>}
                {visibleCols.note && <TableHead>说明</TableHead>}
                <TableHead className='w-[52px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={12}
                    className='h-24 text-center text-sm text-muted-foreground'
                  >
                    当前筛选条件下暂无业务对账记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecords.map((record) => {
                  const hasDiff =
                    record.status !== '已对平' && record.status !== '跨日已平'
                  return (
                    <TableRow key={record.id}>
                      {visibleCols.tradeDate && (
                        <TableCell className='whitespace-nowrap tabular-nums text-muted-foreground'>
                          {record.tradeDate}
                        </TableCell>
                      )}
                      {visibleCols.orderNo && (
                        <TableCell className='whitespace-nowrap font-mono text-xs font-medium'>
                          <button
                            type='button'
                            className='hover:text-primary hover:underline'
                            onClick={() => setSelectedId(record.id)}
                          >
                            {record.orderNo}
                          </button>
                        </TableCell>
                      )}
                      {visibleCols.eventType && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={getEventTypeBadgeClass(record.eventType)}
                          >
                            {record.eventType}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.sku && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {record.sku}
                        </TableCell>
                      )}
                      {visibleCols.platformTxNo && (
                        <TableCell className='whitespace-nowrap font-mono text-xs'>
                          {record.platformTxNo ? (
                            record.platformTxNo
                          ) : (
                            <span className='font-sans text-amber-600 dark:text-amber-400'>
                              缺记录
                            </span>
                          )}
                        </TableCell>
                      )}
                      {visibleCols.qtyPair && (
                        <TableCell className='whitespace-nowrap text-right tabular-nums'>
                          <span>{record.bizQty}</span>
                          <span className='mx-1 text-muted-foreground'>/</span>
                          {record.platformQty === null ? (
                            <span className='text-xs font-medium text-amber-600 dark:text-amber-400'>
                              缺记录
                            </span>
                          ) : (
                            <span>{record.platformQty}</span>
                          )}
                        </TableCell>
                      )}
                      {visibleCols.bizAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.bizAmount}
                            currency={record.currency}
                          />
                        </TableCell>
                      )}
                      {visibleCols.platformAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.platformAmount}
                            currency={record.currency}
                          />
                        </TableCell>
                      )}
                      {visibleCols.diffAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.diffAmount}
                            currency={record.currency}
                            signed
                            highlightDiff
                          />
                        </TableCell>
                      )}
                      {visibleCols.status && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={getBusinessStatusBadgeClass(
                              record.status
                            )}
                          >
                            {record.status}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.note && (
                        <TableCell>
                          <TruncatedNoteCell text={record.note} />
                        </TableCell>
                      )}
                      <TableCell className='text-right'>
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
                          <DropdownMenuContent align='end' className='w-44'>
                            <DropdownMenuItem
                              onClick={() => setSelectedId(record.id)}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查看明细
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                onOpenFullChain(record.orderNo, 'business')
                              }
                            >
                              <GitBranch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              全链路穿透
                            </DropdownMenuItem>
                            {hasDiff && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedId(record.id)
                                  toast.info(
                                    `已定位业务差异单据 ${record.orderNo}（${record.status}）`,
                                    {
                                      description:
                                        '请在右侧明细抽屉核对跨日挂账窗口或发起补录。',
                                    }
                                  )
                                }}
                              >
                                <MessageSquareWarning className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                处理差异
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                notifyDownloadRawBill(record.sourceBillFile)
                              }
                            >
                              <FileSpreadsheet className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              下载原始账单
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                notifyExportReconResult(
                                  '业务对账',
                                  record.orderNo
                                )
                              }
                            >
                              <Download className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              导出对账结果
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

        {/* 75% Wide Right-Side Detail Sheet */}
        <Sheet
          open={Boolean(selectedRecord)}
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        >
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 p-0 sm:w-3/4 sm:max-w-[75vw]'
          >
            {selectedRecord && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <SheetTitle className='font-mono text-base'>
                      业务对账明细 · {selectedRecord.orderNo}
                    </SheetTitle>
                    <Badge
                      variant='outline'
                      className={getEventTypeBadgeClass(
                        selectedRecord.eventType
                      )}
                    >
                      {selectedRecord.eventType}
                    </Badge>
                    <Badge
                      variant='outline'
                      className={getBusinessStatusBadgeClass(
                        selectedRecord.status
                      )}
                    >
                      {selectedRecord.status}
                    </Badge>
                  </div>
                  <SheetDescription>
                    {selectedRecord.entity} · {selectedRecord.channel} · 交易日{' '}
                    {selectedRecord.tradeDate}
                  </SheetDescription>
                </SheetHeader>

                <div className='flex-1 space-y-6 overflow-y-auto px-6 py-5'>
                  {/* Summary Strip */}
                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        业务金额（OMS）
                      </div>
                      <div className='mt-1 text-base font-semibold tabular-nums'>
                        {formatCurrencyAmount(
                          selectedRecord.bizAmount,
                          selectedRecord.currency
                        )}
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        平台金额
                      </div>
                      <div className='mt-1 text-base font-semibold'>
                        <AmountCellText
                          amount={selectedRecord.platformAmount}
                          currency={selectedRecord.currency}
                        />
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        差额（平台 - 业务）
                      </div>
                      <div className='mt-1 text-base font-semibold'>
                        <AmountCellText
                          amount={selectedRecord.diffAmount}
                          currency={selectedRecord.currency}
                          signed
                          highlightDiff
                        />
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        关联结算批次
                      </div>
                      <div className='mt-1 text-base font-semibold'>
                        {selectedRecord.relatedSettlementId ? (
                          <button
                            type='button'
                            className='inline-flex items-center gap-1 font-mono text-primary hover:underline'
                            onClick={() => {
                              setSelectedId(null)
                              onOpenFullChain(
                                selectedRecord.orderNo,
                                'business'
                              )
                            }}
                          >
                            {selectedRecord.relatedSettlementId}
                            <ArrowUpRight className='h-3.5 w-3.5' />
                          </button>
                        ) : (
                          <span className='text-sm font-normal text-muted-foreground'>
                            暂未进入结算
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Cross-day audit note */}
                  {selectedRecord.crossDayAuditNote && (
                    <div className='flex items-start gap-2.5 rounded-lg border border-blue-500/30 bg-blue-500/5 p-3.5 text-sm'>
                      <CalendarClock className='mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400' />
                      <div className='space-y-1'>
                        <div className='font-medium text-blue-700 dark:text-blue-300'>
                          跨日挂账与平账审计留痕
                        </div>
                        <div className='text-xs leading-relaxed text-muted-foreground'>
                          {selectedRecord.crossDayAuditNote}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Side-by-side OMS vs Platform */}
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <div className='rounded-lg border'>
                      <div className='flex items-center justify-between border-b bg-muted/30 px-4 py-2.5'>
                        <span className='flex items-center gap-1.5 text-sm font-medium'>
                          <Building2 className='h-4 w-4 text-muted-foreground' />
                          内部业务侧（OMS / ERP）
                        </span>
                        <Badge variant='outline' className='font-mono text-xs'>
                          {selectedRecord.omsSourceTable}
                        </Badge>
                      </div>
                      <dl className='divide-y text-sm'>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>原订单号</dt>
                          <dd className='font-mono font-medium'>
                            {selectedRecord.orderNo}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>SKU 编码</dt>
                          <dd className='font-mono'>{selectedRecord.sku}</dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>交易类型</dt>
                          <dd>{selectedRecord.eventType}</dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>记账时间戳</dt>
                          <dd className='tabular-nums'>
                            {selectedRecord.tradeDate} 14:22:08 UTC
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>业务数量</dt>
                          <dd className='tabular-nums'>
                            {selectedRecord.bizQty}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>业务金额</dt>
                          <dd className='font-medium tabular-nums'>
                            {formatCurrencyAmount(
                              selectedRecord.bizAmount,
                              selectedRecord.currency
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className='rounded-lg border'>
                      <div className='flex items-center justify-between border-b bg-muted/30 px-4 py-2.5'>
                        <span className='flex items-center gap-1.5 text-sm font-medium'>
                          <Layers className='h-4 w-4 text-muted-foreground' />
                          外部平台侧（{selectedRecord.channel}）
                        </span>
                        <Badge variant='outline' className='font-mono text-xs'>
                          {selectedRecord.sourceBillFile}
                        </Badge>
                      </div>
                      <dl className='divide-y text-sm'>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>平台交易号</dt>
                          <dd className='font-mono'>
                            {selectedRecord.platformTxNo ?? (
                              <span className='font-sans text-xs font-medium text-amber-600 dark:text-amber-400'>
                                缺记录
                              </span>
                            )}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>匹配 SKU</dt>
                          <dd className='font-mono'>
                            {selectedRecord.platformTxNo ? (
                              selectedRecord.sku
                            ) : (
                              <span className='font-sans text-xs text-muted-foreground'>
                                待平台回传
                              </span>
                            )}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>平台事件</dt>
                          <dd>
                            {selectedRecord.platformTxNo ? (
                              selectedRecord.eventType
                            ) : (
                              <span className='text-xs text-muted-foreground'>
                                缺记录
                              </span>
                            )}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>平台入账时间</dt>
                          <dd className='tabular-nums'>
                            {selectedRecord.platformTxNo ? (
                              `${selectedRecord.tradeDate} 14:25:41 UTC`
                            ) : (
                              <span className='text-xs text-amber-600 dark:text-amber-400'>
                                尚未到达
                              </span>
                            )}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>平台数量</dt>
                          <dd className='tabular-nums'>
                            {selectedRecord.platformQty === null ? (
                              <span className='text-xs font-medium text-amber-600 dark:text-amber-400'>
                                缺记录
                              </span>
                            ) : (
                              selectedRecord.platformQty
                            )}
                          </dd>
                        </div>
                        <div className='flex items-center justify-between px-4 py-2.5'>
                          <dt className='text-muted-foreground'>平台金额</dt>
                          <dd className='font-medium'>
                            <AmountCellText
                              amount={selectedRecord.platformAmount}
                              currency={selectedRecord.currency}
                            />
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {/* Audit note */}
                  <div className='rounded-lg border bg-muted/20 p-4 text-sm'>
                    <div className='mb-1 text-xs font-medium text-muted-foreground'>
                      核对说明
                    </div>
                    <p className='leading-relaxed'>{selectedRecord.note}</p>
                  </div>
                </div>

                <SheetFooter className='flex-row flex-wrap items-center justify-between gap-2 border-t px-6 py-4 sm:justify-between'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() =>
                        notifyDownloadRawBill(selectedRecord.sourceBillFile)
                      }
                    >
                      <FileSpreadsheet className='mr-1.5 h-4 w-4' />
                      下载原始账单
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() =>
                        notifyExportReconResult(
                          '业务对账',
                          selectedRecord.orderNo
                        )
                      }
                    >
                      <Download className='mr-1.5 h-4 w-4' />
                      导出对账结果
                    </Button>
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => {
                      setSelectedId(null)
                      onOpenFullChain(selectedRecord.orderNo, 'business')
                    }}
                  >
                    <GitBranch className='mr-1.5 h-4 w-4' />
                    全链路穿透
                  </Button>
                </SheetFooter>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}

/* ============================================================================
 * 2. 结算对账表（账单批次层：系统应结 vs 平台实结）
 * ========================================================================== */

type SettlementColKey =
  | 'periodRange'
  | 'settlementId'
  | 'channel'
  | 'ruleBasisLabel'
  | 'expectedAmount'
  | 'actualAmount'
  | 'diffAmount'
  | 'status'
  | 'note'

const SETTLEMENT_COL_LABELS: Record<SettlementColKey, string> = {
  periodRange: '结算周期',
  settlementId: '结算单号',
  channel: '渠道',
  ruleBasisLabel: '费率依据',
  expectedAmount: '系统应结',
  actualAmount: '平台实结',
  diffAmount: '差额',
  status: '结果',
  note: '说明',
}

const SETTLEMENT_STATUS_OPTIONS: SettlementReconStatus[] = [
  '已对平',
  '结算差异',
  '申诉中',
  '待出账',
  '缺计算依据',
]

export function SettlementReconTable({
  records,
  initialChannelFilter,
  initialDiffOnly = false,
  onOpenFullChain,
  onAppealSettlement,
}: SettlementReconTableProps) {
  const [channelFilter, setChannelFilter] = useState<string>(
    initialChannelFilter || ALL_CHANNELS
  )
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES)
  const [diffOnly, setDiffOnly] = useState<boolean>(initialDiffOnly)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [visibleCols, setVisibleCols] = useState<
    Record<SettlementColKey, boolean>
  >({
    periodRange: true,
    settlementId: true,
    channel: false,
    ruleBasisLabel: true,
    expectedAmount: true,
    actualAmount: true,
    diffAmount: true,
    status: true,
    note: false,
  })

  useEffect(() => {
    setChannelFilter(initialChannelFilter || ALL_CHANNELS)
  }, [initialChannelFilter])

  useEffect(() => {
    setDiffOnly(initialDiffOnly)
  }, [initialDiffOnly])

  const channels = useMemo(() => {
    const set = new Set<string>(['Amazon US'])
    for (const r of records) set.add(r.channel)
    return Array.from(set)
  }, [records])

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return records.filter((r) => {
      if (channelFilter !== ALL_CHANNELS && r.channel !== channelFilter) {
        return false
      }
      if (statusFilter !== ALL_STATUSES && r.status !== statusFilter) {
        return false
      }
      if (diffOnly && r.status === '已对平') {
        return false
      }
      if (q) {
        const hay = [
          r.settlementId,
          r.periodRange,
          r.channel,
          r.ruleBasisLabel,
          r.orderNos.join(' '),
          r.payoutIds.join(' '),
          r.note,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [records, channelFilter, statusFilter, diffOnly, searchQuery])

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) ?? null,
    [records, selectedId]
  )

  const toggleCol = (key: SettlementColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleTriggerAppeal = (record: SettlementReconRecord) => {
    if (onAppealSettlement) {
      onAppealSettlement(record.settlementId)
    }
    toast.success(`已就结算单 ${record.settlementId} 发起平台费率申诉`, {
      description: `争议差额 ${formatCurrencyAmount(record.diffAmount, record.currency, true)} 将保持挂账直至平台返款，不会自动改为已平。`,
    })
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className='space-y-3'>
        {/* Filter Bar */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-wrap items-center gap-2'>
            <Select value={channelFilter} onValueChange={setChannelFilter}>
              <SelectTrigger size='sm' className='w-[140px]'>
                <SelectValue placeholder='全部渠道' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CHANNELS}>全部渠道</SelectItem>
                {channels.map((ch) => (
                  <SelectItem key={ch} value={ch}>
                    {ch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger size='sm' className='w-[132px]'>
                <SelectValue placeholder='全部结果' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>全部结果</SelectItem>
                {SETTLEMENT_STATUS_OPTIONS.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type='button'
              size='sm'
              variant={diffOnly ? 'default' : 'outline'}
              onClick={() => setDiffOnly((prev) => !prev)}
              className='h-8 gap-1.5'
            >
              <Filter className='h-3.5 w-3.5' />
              仅看差异
            </Button>

            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='搜索结算单号 / 订单号 / 费率...'
                className='h-8 w-[210px] pl-8 text-xs'
              />
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-8 gap-1.5'>
                <MixerHorizontalIcon className='h-3.5 w-3.5' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel>显示列</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(SETTLEMENT_COL_LABELS) as SettlementColKey[]).map(
                (key) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={() => toggleCol(key)}
                  >
                    {SETTLEMENT_COL_LABELS[key]}
                  </DropdownMenuCheckboxItem>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Table */}
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                {visibleCols.periodRange && <TableHead>结算周期</TableHead>}
                {visibleCols.settlementId && <TableHead>结算单号</TableHead>}
                {visibleCols.channel && <TableHead>渠道</TableHead>}
                {visibleCols.ruleBasisLabel && <TableHead>费率依据</TableHead>}
                {visibleCols.expectedAmount && (
                  <TableHead className='text-right'>系统应结</TableHead>
                )}
                {visibleCols.actualAmount && (
                  <TableHead className='text-right'>平台实结</TableHead>
                )}
                {visibleCols.diffAmount && (
                  <TableHead className='text-right'>差额</TableHead>
                )}
                {visibleCols.status && <TableHead>结果</TableHead>}
                {visibleCols.note && <TableHead>说明</TableHead>}
                <TableHead className='w-[52px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className='h-24 text-center text-sm text-muted-foreground'
                  >
                    当前筛选条件下暂无结算对账记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecords.map((record) => {
                  const canAppeal = record.status === '结算差异'
                  const hasOtherDiff =
                    record.status !== '已对平' && record.status !== '结算差异'
                  return (
                    <TableRow key={record.id}>
                      {visibleCols.periodRange && (
                        <TableCell className='whitespace-nowrap text-xs tabular-nums text-muted-foreground'>
                          {record.periodRange}
                        </TableCell>
                      )}
                      {visibleCols.settlementId && (
                        <TableCell className='whitespace-nowrap font-mono text-xs font-medium'>
                          <button
                            type='button'
                            className='hover:text-primary hover:underline'
                            onClick={() => setSelectedId(record.id)}
                          >
                            {record.settlementId}
                          </button>
                        </TableCell>
                      )}
                      {visibleCols.channel && (
                        <TableCell className='whitespace-nowrap text-xs'>
                          {record.channel}
                        </TableCell>
                      )}
                      {visibleCols.ruleBasisLabel && (
                        <TableCell className='whitespace-nowrap text-xs text-muted-foreground'>
                          {record.ruleBasisLabel}
                        </TableCell>
                      )}
                      {visibleCols.expectedAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.expectedAmount}
                            currency={record.currency}
                          />
                        </TableCell>
                      )}
                      {visibleCols.actualAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.actualAmount}
                            currency={record.currency}
                          />
                        </TableCell>
                      )}
                      {visibleCols.diffAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.diffAmount}
                            currency={record.currency}
                            signed
                            highlightDiff
                          />
                        </TableCell>
                      )}
                      {visibleCols.status && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={getSettlementStatusBadgeClass(
                              record.status
                            )}
                          >
                            {record.status}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.note && (
                        <TableCell>
                          <TruncatedNoteCell text={record.note} />
                        </TableCell>
                      )}
                      <TableCell className='text-right'>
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
                          <DropdownMenuContent align='end' className='w-44'>
                            <DropdownMenuItem
                              onClick={() => setSelectedId(record.id)}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查看明细
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                onOpenFullChain(
                                  record.disputedOrderNo || record.settlementId,
                                  'settlement'
                                )
                              }
                            >
                              <GitBranch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              全链路穿透
                            </DropdownMenuItem>
                            {canAppeal && (
                              <DropdownMenuItem
                                onClick={() => handleTriggerAppeal(record)}
                              >
                                <MessageSquareWarning className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                发起申诉
                              </DropdownMenuItem>
                            )}
                            {hasOtherDiff && (
                              <DropdownMenuItem
                                onClick={() => setSelectedId(record.id)}
                              >
                                <MessageSquareWarning className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                处理差异
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                notifyDownloadRawBill(record.sourceBillFile)
                              }
                            >
                              <FileSpreadsheet className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              下载原始账单
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                notifyExportReconResult(
                                  '结算对账',
                                  record.settlementId
                                )
                              }
                            >
                              <Download className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              导出对账结果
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

        {/* 75% Wide Right-Side Detail Sheet */}
        <Sheet
          open={Boolean(selectedRecord)}
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        >
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 p-0 sm:w-3/4 sm:max-w-[75vw]'
          >
            {selectedRecord && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <SheetTitle className='font-mono text-base'>
                      结算对账明细 · {selectedRecord.settlementId}
                    </SheetTitle>
                    <Badge
                      variant='outline'
                      className={getSettlementStatusBadgeClass(
                        selectedRecord.status
                      )}
                    >
                      {selectedRecord.status}
                    </Badge>
                  </div>
                  <SheetDescription>
                    {selectedRecord.entity} · {selectedRecord.channel} · 结算周期{' '}
                    {selectedRecord.periodRange}（出账日{' '}
                    {selectedRecord.billDate}）
                  </SheetDescription>
                </SheetHeader>

                <div className='flex-1 space-y-6 overflow-y-auto px-6 py-5'>
                  {/* Summary Strip */}
                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        系统应结金额
                      </div>
                      <div className='mt-1 text-base font-semibold tabular-nums'>
                        {formatCurrencyAmount(
                          selectedRecord.expectedAmount,
                          selectedRecord.currency
                        )}
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        平台实结金额
                      </div>
                      <div className='mt-1 text-base font-semibold tabular-nums'>
                        {formatCurrencyAmount(
                          selectedRecord.actualAmount,
                          selectedRecord.currency
                        )}
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        结算差额（实结 - 应结）
                      </div>
                      <div className='mt-1 text-base font-semibold'>
                        <AmountCellText
                          amount={selectedRecord.diffAmount}
                          currency={selectedRecord.currency}
                          signed
                          highlightDiff
                        />
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        费率计算依据
                      </div>
                      <div className='mt-1 text-xs font-medium leading-snug'>
                        {selectedRecord.ruleBasisLabel}
                      </div>
                    </div>
                  </div>

                  {/* Discrepancy Appeal Banner */}
                  {selectedRecord.status === '结算差异' && (
                    <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3.5'>
                      <div className='flex items-start gap-2.5'>
                        <AlertCircle className='mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400' />
                        <div className='space-y-0.5'>
                          <div className='text-sm font-medium text-rose-700 dark:text-rose-300'>
                            存在结算费率多扣差异（
                            {formatCurrencyAmount(
                              selectedRecord.diffAmount,
                              selectedRecord.currency,
                              true
                            )}
                            ）
                          </div>
                          <div className='text-xs text-muted-foreground'>
                            {selectedRecord.note}
                          </div>
                        </div>
                      </div>
                      <Button
                        type='button'
                        size='sm'
                        variant='destructive'
                        onClick={() => handleTriggerAppeal(selectedRecord)}
                      >
                        <MessageSquareWarning className='mr-1.5 h-4 w-4' />
                        发起申诉
                      </Button>
                    </div>
                  )}

                  {selectedRecord.status === '申诉中' && (
                    <div className='flex items-start gap-2.5 rounded-lg border border-purple-500/30 bg-purple-500/5 p-3.5 text-sm'>
                      <Clock className='mt-0.5 h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400' />
                      <div className='space-y-0.5'>
                        <div className='font-medium text-purple-700 dark:text-purple-300'>
                          平台申诉处理中（差额保留不改平）
                        </div>
                        <div className='text-xs text-muted-foreground'>
                          {selectedRecord.note}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Metadata */}
                  <div className='grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-4 text-xs sm:grid-cols-3'>
                    <div>
                      <span className='text-muted-foreground'>原始结算单：</span>
                      <span className='font-mono font-medium'>
                        {selectedRecord.sourceBillFile}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>包含订单：</span>
                      <span className='inline-flex flex-wrap gap-1.5'>
                        {selectedRecord.orderNos.map((orderNo) => (
                          <button
                            key={orderNo}
                            type='button'
                            className='font-mono font-medium text-primary hover:underline'
                            onClick={() => {
                              setSelectedId(null)
                              onOpenFullChain(orderNo, 'settlement')
                            }}
                          >
                            {orderNo}
                          </button>
                        ))}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>
                        下游打款指令：
                      </span>
                      <span className='font-mono font-medium'>
                        {selectedRecord.payoutIds.join(' / ') || '待打款'}
                      </span>
                    </div>
                  </div>

                  {/* Full Fee Line Breakdown Table */}
                  <div className='space-y-2'>
                    <div className='flex items-center justify-between'>
                      <h4 className='text-sm font-semibold'>
                        结算费用项逐行核对明细
                      </h4>
                      <span className='text-xs text-muted-foreground'>
                        点击订单号可穿透至全链路视图
                      </span>
                    </div>
                    <div className='rounded-md border'>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>订单号</TableHead>
                            <TableHead>费用项</TableHead>
                            <TableHead>规则版本与依据</TableHead>
                            <TableHead className='text-right'>
                              系统应结
                            </TableHead>
                            <TableHead className='text-right'>
                              平台实结
                            </TableHead>
                            <TableHead className='text-right'>差额</TableHead>
                            <TableHead>说明</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedRecord.feeLines.map((line) => (
                            <TableRow
                              key={line.id}
                              className={
                                line.diffAmount !== 0
                                  ? 'bg-rose-500/5 hover:bg-rose-500/10'
                                  : undefined
                              }
                            >
                              <TableCell className='whitespace-nowrap font-mono text-xs'>
                                {line.orderNo ? (
                                  <button
                                    type='button'
                                    className='inline-flex items-center gap-0.5 font-medium text-primary hover:underline'
                                    onClick={() => {
                                      setSelectedId(null)
                                      onOpenFullChain(
                                        line.orderNo!,
                                        'settlement'
                                      )
                                    }}
                                  >
                                    {line.orderNo}
                                    <ArrowUpRight className='h-3 w-3' />
                                  </button>
                                ) : (
                                  <span className='text-muted-foreground'>
                                    批次级
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-xs font-medium'>
                                {line.category}
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                {line.ruleBasis}
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-right text-xs tabular-nums'>
                                {formatCurrencyAmount(
                                  line.expectedAmount,
                                  selectedRecord.currency
                                )}
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-right text-xs tabular-nums'>
                                {formatCurrencyAmount(
                                  line.actualAmount,
                                  selectedRecord.currency
                                )}
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-right text-xs'>
                                <AmountCellText
                                  amount={line.diffAmount}
                                  currency={selectedRecord.currency}
                                  signed
                                  highlightDiff
                                />
                              </TableCell>
                              <TableCell className='text-xs text-muted-foreground'>
                                {line.note || '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>

                <SheetFooter className='flex-row flex-wrap items-center justify-between gap-2 border-t px-6 py-4 sm:justify-between'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() =>
                        notifyDownloadRawBill(selectedRecord.sourceBillFile)
                      }
                    >
                      <FileSpreadsheet className='mr-1.5 h-4 w-4' />
                      下载原始账单
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() =>
                        notifyExportReconResult(
                          '结算对账',
                          selectedRecord.settlementId
                        )
                      }
                    >
                      <Download className='mr-1.5 h-4 w-4' />
                      导出对账结果
                    </Button>
                  </div>
                  <div className='flex items-center gap-2'>
                    {selectedRecord.status === '结算差异' && (
                      <Button
                        type='button'
                        size='sm'
                        variant='destructive'
                        onClick={() => handleTriggerAppeal(selectedRecord)}
                      >
                        <MessageSquareWarning className='mr-1.5 h-4 w-4' />
                        发起申诉
                      </Button>
                    )}
                    <Button
                      type='button'
                      size='sm'
                      onClick={() => {
                        setSelectedId(null)
                        onOpenFullChain(
                          selectedRecord.disputedOrderNo ||
                            selectedRecord.settlementId,
                          'settlement'
                        )
                      }}
                    >
                      <GitBranch className='mr-1.5 h-4 w-4' />
                      全链路穿透
                    </Button>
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

/* ============================================================================
 * 3. 资金对账表（打款指令 vs 银行入账流水）
 * ========================================================================== */

type FundingColKey =
  | 'payoutDate'
  | 'payoutId'
  | 'bankAccount'
  | 'expectedArrivalDate'
  | 'payoutAmount'
  | 'arrivedAmount'
  | 'unarrivedAmount'
  | 'progressStatus'
  | 'reconStatus'
  | 'note'

const FUNDING_COL_LABELS: Record<FundingColKey, string> = {
  payoutDate: '打款日',
  payoutId: '打款号',
  bankAccount: '收款账户',
  expectedArrivalDate: '预计到账日',
  payoutAmount: '打款金额',
  arrivedAmount: '累计到账',
  unarrivedAmount: '未达金额',
  progressStatus: '到账进度',
  reconStatus: '核对结果',
  note: '说明',
}

const FUNDING_STATUS_OPTIONS: FundingReconStatus[] = [
  '已对平',
  '部分到账 · 待核',
  '资金短款',
  '在途待核',
  '待打款',
  '孤立流水',
]

export function FundingReconTable({
  records,
  initialChannelFilter,
  initialDiffOnly = false,
  onOpenFullChain,
}: FundingReconTableProps) {
  const [channelFilter, setChannelFilter] = useState<string>(
    initialChannelFilter || ALL_CHANNELS
  )
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES)
  const [diffOnly, setDiffOnly] = useState<boolean>(initialDiffOnly)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [visibleCols, setVisibleCols] = useState<Record<FundingColKey, boolean>>(
    {
      payoutDate: true,
      payoutId: true,
      bankAccount: true,
      expectedArrivalDate: false,
      payoutAmount: true,
      arrivedAmount: true,
      unarrivedAmount: true,
      progressStatus: true,
      reconStatus: true,
      note: false,
    }
  )

  useEffect(() => {
    setChannelFilter(initialChannelFilter || ALL_CHANNELS)
  }, [initialChannelFilter])

  useEffect(() => {
    setDiffOnly(initialDiffOnly)
  }, [initialDiffOnly])

  const channels = useMemo(() => {
    const set = new Set<string>(['Amazon US'])
    for (const r of records) set.add(r.channel)
    return Array.from(set)
  }, [records])

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return records.filter((r) => {
      if (channelFilter !== ALL_CHANNELS && r.channel !== channelFilter) {
        return false
      }
      if (statusFilter !== ALL_STATUSES && r.reconStatus !== statusFilter) {
        return false
      }
      if (diffOnly && r.reconStatus === '已对平') {
        return false
      }
      if (q) {
        const hay = [
          r.payoutId ?? '',
          r.bankAccount,
          r.channel,
          r.relatedSettlementId ?? '',
          r.relatedOrderNos.join(' '),
          r.note,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [records, channelFilter, statusFilter, diffOnly, searchQuery])

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) ?? null,
    [records, selectedId]
  )

  const toggleCol = (key: FundingColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className='space-y-3'>
        {/* Filter Bar */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-wrap items-center gap-2'>
            <Select value={channelFilter} onValueChange={setChannelFilter}>
              <SelectTrigger size='sm' className='w-[140px]'>
                <SelectValue placeholder='全部渠道' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CHANNELS}>全部渠道</SelectItem>
                {channels.map((ch) => (
                  <SelectItem key={ch} value={ch}>
                    {ch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger size='sm' className='w-[148px]'>
                <SelectValue placeholder='全部结果' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>全部结果</SelectItem>
                {FUNDING_STATUS_OPTIONS.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type='button'
              size='sm'
              variant={diffOnly ? 'default' : 'outline'}
              onClick={() => setDiffOnly((prev) => !prev)}
              className='h-8 gap-1.5'
            >
              <Filter className='h-3.5 w-3.5' />
              仅看差异
            </Button>

            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='搜索打款号 / 结算批次 / 账户...'
                className='h-8 w-[210px] pl-8 text-xs'
              />
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-8 gap-1.5'>
                <MixerHorizontalIcon className='h-3.5 w-3.5' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel>显示列</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(FUNDING_COL_LABELS) as FundingColKey[]).map(
                (key) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={() => toggleCol(key)}
                  >
                    {FUNDING_COL_LABELS[key]}
                  </DropdownMenuCheckboxItem>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Table */}
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                {visibleCols.payoutDate && <TableHead>打款日</TableHead>}
                {visibleCols.payoutId && <TableHead>打款号</TableHead>}
                {visibleCols.bankAccount && <TableHead>收款账户</TableHead>}
                {visibleCols.expectedArrivalDate && (
                  <TableHead>预计到账日</TableHead>
                )}
                {visibleCols.payoutAmount && (
                  <TableHead className='text-right'>打款金额</TableHead>
                )}
                {visibleCols.arrivedAmount && (
                  <TableHead className='text-right'>累计到账</TableHead>
                )}
                {visibleCols.unarrivedAmount && (
                  <TableHead className='text-right'>未达金额</TableHead>
                )}
                {visibleCols.progressStatus && <TableHead>到账进度</TableHead>}
                {visibleCols.reconStatus && <TableHead>核对结果</TableHead>}
                {visibleCols.note && <TableHead>说明</TableHead>}
                <TableHead className='w-[52px] text-right'>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className='h-24 text-center text-sm text-muted-foreground'
                  >
                    当前筛选条件下暂无资金对账记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecords.map((record) => {
                  const hasDiff = record.reconStatus !== '已对平'
                  const unarrivedSigned =
                    record.unarrivedAmount === null
                      ? null
                      : record.unarrivedAmount > 0
                        ? -record.unarrivedAmount
                        : 0
                  const chainQuery =
                    record.payoutId ||
                    record.relatedSettlementId ||
                    record.relatedOrderNos[0] ||
                    record.id

                  return (
                    <TableRow key={record.id}>
                      {visibleCols.payoutDate && (
                        <TableCell className='whitespace-nowrap tabular-nums text-muted-foreground'>
                          {record.payoutDate}
                        </TableCell>
                      )}
                      {visibleCols.payoutId && (
                        <TableCell className='whitespace-nowrap font-mono text-xs font-medium'>
                          {record.payoutId ? (
                            <button
                              type='button'
                              className='hover:text-primary hover:underline'
                              onClick={() => setSelectedId(record.id)}
                            >
                              {record.payoutId}
                            </button>
                          ) : (
                            <span className='font-sans text-amber-600 dark:text-amber-400'>
                              缺记录
                            </span>
                          )}
                        </TableCell>
                      )}
                      {visibleCols.bankAccount && (
                        <TableCell className='whitespace-nowrap text-xs'>
                          {record.bankAccount}
                        </TableCell>
                      )}
                      {visibleCols.expectedArrivalDate && (
                        <TableCell className='whitespace-nowrap tabular-nums text-muted-foreground'>
                          {record.expectedArrivalDate}
                        </TableCell>
                      )}
                      {visibleCols.payoutAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.payoutAmount}
                            currency={record.currency}
                          />
                        </TableCell>
                      )}
                      {visibleCols.arrivedAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={record.arrivedAmount}
                            currency={record.currency}
                          />
                        </TableCell>
                      )}
                      {visibleCols.unarrivedAmount && (
                        <TableCell className='whitespace-nowrap text-right'>
                          <AmountCellText
                            amount={unarrivedSigned}
                            currency={record.currency}
                            signed
                            highlightDiff
                          />
                        </TableCell>
                      )}
                      {visibleCols.progressStatus && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={getFundingProgressBadgeClass(
                              record.progressStatus
                            )}
                          >
                            {record.progressStatus}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.reconStatus && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={getFundingReconBadgeClass(
                              record.reconStatus
                            )}
                          >
                            {record.reconStatus}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.note && (
                        <TableCell>
                          <TruncatedNoteCell text={record.note} />
                        </TableCell>
                      )}
                      <TableCell className='text-right'>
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
                          <DropdownMenuContent align='end' className='w-44'>
                            <DropdownMenuItem
                              onClick={() => setSelectedId(record.id)}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查看明细
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                onOpenFullChain(chainQuery, 'funding')
                              }
                            >
                              <GitBranch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              全链路穿透
                            </DropdownMenuItem>
                            {hasDiff && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedId(record.id)
                                  toast.info(
                                    `已定位资金异常 ${record.payoutId ?? record.id}（${record.reconStatus}）`,
                                    {
                                      description:
                                        '请在右侧明细抽屉核对银行流水认领记录与预计到账日。',
                                    }
                                  )
                                }}
                              >
                                <MessageSquareWarning className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                处理差异
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                notifyDownloadRawBill(record.sourceBillFile)
                              }
                            >
                              <FileSpreadsheet className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              下载原始账单
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                notifyExportReconResult(
                                  '资金对账',
                                  record.payoutId ?? record.id
                                )
                              }
                            >
                              <Download className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              导出对账结果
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

        {/* 75% Wide Right-Side Detail Sheet */}
        <Sheet
          open={Boolean(selectedRecord)}
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        >
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 p-0 sm:w-3/4 sm:max-w-[75vw]'
          >
            {selectedRecord && (
              <>
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <SheetTitle className='font-mono text-base'>
                      资金对账明细 · {selectedRecord.payoutId ?? '孤立银行流水'}
                    </SheetTitle>
                    <Badge
                      variant='outline'
                      className={getFundingProgressBadgeClass(
                        selectedRecord.progressStatus
                      )}
                    >
                      {selectedRecord.progressStatus}
                    </Badge>
                    <Badge
                      variant='outline'
                      className={getFundingReconBadgeClass(
                        selectedRecord.reconStatus
                      )}
                    >
                      {selectedRecord.reconStatus}
                    </Badge>
                  </div>
                  <SheetDescription>
                    {selectedRecord.entity} · {selectedRecord.channel} · 收款账户{' '}
                    {selectedRecord.bankAccount}
                  </SheetDescription>
                </SheetHeader>

                <div className='flex-1 space-y-6 overflow-y-auto px-6 py-5'>
                  {/* Summary Strip */}
                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        打款指令金额
                      </div>
                      <div className='mt-1 text-base font-semibold'>
                        <AmountCellText
                          amount={selectedRecord.payoutAmount}
                          currency={selectedRecord.currency}
                        />
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        累计银行到账
                      </div>
                      <div className='mt-1 text-base font-semibold tabular-nums'>
                        {formatCurrencyAmount(
                          selectedRecord.arrivedAmount,
                          selectedRecord.currency
                        )}
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        未达 / 短款金额
                      </div>
                      <div className='mt-1 text-base font-semibold'>
                        <AmountCellText
                          amount={
                            selectedRecord.unarrivedAmount === null
                              ? null
                              : selectedRecord.unarrivedAmount > 0
                                ? -selectedRecord.unarrivedAmount
                                : 0
                          }
                          currency={selectedRecord.currency}
                          signed
                          highlightDiff
                        />
                      </div>
                    </div>
                    <div className='rounded-lg border bg-muted/30 p-3'>
                      <div className='text-xs text-muted-foreground'>
                        预计到账日
                      </div>
                      <div className='mt-1 text-base font-semibold tabular-nums'>
                        {selectedRecord.expectedArrivalDate}
                      </div>
                    </div>
                  </div>

                  {/* Payout Meta */}
                  <div className='grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-4 text-xs sm:grid-cols-3'>
                    <div>
                      <span className='text-muted-foreground'>打款日期：</span>
                      <span className='font-medium tabular-nums'>
                        {selectedRecord.payoutDate}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>预计到账日：</span>
                      <span className='font-medium tabular-nums'>
                        {selectedRecord.expectedArrivalDate}
                      </span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>银行流水文件：</span>
                      <span className='font-mono font-medium'>
                        {selectedRecord.sourceBillFile}
                      </span>
                    </div>
                  </div>

                  {/* Bank Allocation List */}
                  <div className='space-y-2'>
                    <div className='flex items-center justify-between'>
                      <h4 className='flex items-center gap-1.5 text-sm font-semibold'>
                        <Landmark className='h-4 w-4 text-muted-foreground' />
                        银行入账流水匹配明细
                      </h4>
                      <span className='text-xs text-muted-foreground'>
                        共 {selectedRecord.bankAllocations.length} 笔入账记录
                      </span>
                    </div>

                    {selectedRecord.bankAllocations.length === 0 ? (
                      <div className='flex items-center gap-2 rounded-lg border border-dashed p-4 text-xs text-muted-foreground'>
                        <Clock className='h-4 w-4 shrink-0 text-blue-500' />
                        暂无银行入账流水，资金在途（预计到账日{' '}
                        {selectedRecord.expectedArrivalDate}，未逾期不计短款）。
                      </div>
                    ) : (
                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>银行流水号</TableHead>
                              <TableHead>到账日</TableHead>
                              <TableHead>收款账户</TableHead>
                              <TableHead className='text-right'>
                                认领金额
                              </TableHead>
                              <TableHead>说明</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedRecord.bankAllocations.map((alloc) => (
                              <TableRow key={alloc.bankTxnId}>
                                <TableCell className='whitespace-nowrap font-mono text-xs font-medium'>
                                  {alloc.bankTxnId}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-xs tabular-nums text-muted-foreground'>
                                  {alloc.arrivedDate}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-xs'>
                                  {alloc.bankAccount}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-right text-xs font-medium tabular-nums'>
                                  {formatCurrencyAmount(
                                    alloc.allocatedAmount,
                                    alloc.currency
                                  )}
                                </TableCell>
                                <TableCell className='text-xs text-muted-foreground'>
                                  {alloc.note}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>

                  {/* Related Settlement Batch & Orders */}
                  <div className='space-y-3 rounded-lg border p-4'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <h4 className='text-sm font-semibold'>
                        关联结算批次与订单追溯
                      </h4>
                      {selectedRecord.batchTotalPayout !== null && (
                        <Badge variant='secondary' className='tabular-nums'>
                          所属批次总打款：
                          {formatCurrencyAmount(
                            selectedRecord.batchTotalPayout,
                            selectedRecord.currency
                          )}
                        </Badge>
                      )}
                    </div>

                    <div className='grid grid-cols-1 gap-3 text-xs sm:grid-cols-2'>
                      <div className='rounded-md bg-muted/30 p-3'>
                        <div className='text-muted-foreground'>关联结算批次</div>
                        <div className='mt-1 font-mono text-sm font-medium'>
                          {selectedRecord.relatedSettlementId ? (
                            <button
                              type='button'
                              className='inline-flex items-center gap-1 text-primary hover:underline'
                              onClick={() => {
                                setSelectedId(null)
                                onOpenFullChain(
                                  selectedRecord.relatedSettlementId!,
                                  'funding'
                                )
                              }}
                            >
                              {selectedRecord.relatedSettlementId}
                              <ArrowUpRight className='h-3.5 w-3.5' />
                            </button>
                          ) : (
                            <span className='font-sans text-muted-foreground'>
                              无关联结算单
                            </span>
                          )}
                        </div>
                      </div>

                      <div className='rounded-md bg-muted/30 p-3'>
                        <div className='text-muted-foreground'>
                          批次覆盖订单（仅用于追溯）
                        </div>
                        <div className='mt-1 flex flex-wrap gap-2'>
                          {selectedRecord.relatedOrderNos.length === 0 ? (
                            <span className='text-muted-foreground'>无</span>
                          ) : (
                            selectedRecord.relatedOrderNos.map((orderNo) => (
                              <button
                                key={orderNo}
                                type='button'
                                className='inline-flex items-center gap-0.5 font-mono text-sm font-medium text-primary hover:underline'
                                onClick={() => {
                                  setSelectedId(null)
                                  onOpenFullChain(orderNo, 'funding')
                                }}
                              >
                                {orderNo}
                                <ArrowUpRight className='h-3 w-3' />
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className='flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground'>
                      <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
                      <span>
                        口径说明：平台按结算批次（
                        {selectedRecord.relatedSettlementId ?? '无'}
                        {selectedRecord.batchTotalPayout !== null
                          ? `，批次合计 ${formatCurrencyAmount(selectedRecord.batchTotalPayout, selectedRecord.currency)}`
                          : ''}
                        ）拆分打款，上方订单列表仅用于全链路追溯定位，
                        <strong>
                          严禁将批次打款金额与订单金额重复相加，也不按单笔订单二次分摊银行入账。
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Audit note */}
                  <div className='rounded-lg border bg-muted/20 p-4 text-sm'>
                    <div className='mb-1 text-xs font-medium text-muted-foreground'>
                      核对说明
                    </div>
                    <p className='leading-relaxed'>{selectedRecord.note}</p>
                  </div>
                </div>

                <SheetFooter className='flex-row flex-wrap items-center justify-between gap-2 border-t px-6 py-4 sm:justify-between'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() =>
                        notifyDownloadRawBill(selectedRecord.sourceBillFile)
                      }
                    >
                      <FileSpreadsheet className='mr-1.5 h-4 w-4' />
                      下载原始账单
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() =>
                        notifyExportReconResult(
                          '资金对账',
                          selectedRecord.payoutId ?? selectedRecord.id
                        )
                      }
                    >
                      <Download className='mr-1.5 h-4 w-4' />
                      导出对账结果
                    </Button>
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => {
                      setSelectedId(null)
                      onOpenFullChain(
                        selectedRecord.payoutId ||
                          selectedRecord.relatedSettlementId ||
                          selectedRecord.relatedOrderNos[0] ||
                          selectedRecord.id,
                        'funding'
                      )
                    }}
                  >
                    <GitBranch className='mr-1.5 h-4 w-4' />
                    全链路穿透
                  </Button>
                </SheetFooter>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}
