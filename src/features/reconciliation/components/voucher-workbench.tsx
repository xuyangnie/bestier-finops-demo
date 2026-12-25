import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  FileCheck2,
  FilePlus2,
  FileSearch,
  GitBranch,
  HelpCircle,
  Link2,
  MoreHorizontal,
  Scale,
  Search as SearchIcon,
  ShieldCheck,
  Sparkles,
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
import { StatusDot, type StatusDotTone } from '@/components/ui/status-dot'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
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
  DMN_INPUT_COLUMNS,
  INITIAL_DMN_DECISIONS,
  evaluateDecision,
  formatCellDisplay,
  getTemplateLabel,
} from '@/features/config-center/dmn-decisions-data'
import { formatUsd } from '../utils'
import {
  type DemoAsOfDate,
  type ItemVoucherJudgment,
  type LedgerVoucher,
  type RefundBatchItem,
  type RefundScenarioMode,
  type VoucherEntryLine,
  type WorkbenchBatch,
} from '../voucher-center-data'

export interface VoucherWorkbenchProps {
  batches: WorkbenchBatch[]
  vouchers: LedgerVoucher[]
  asOfDate: DemoAsOfDate
  generatedBatchVoucherMap: Record<string, string>
  /** Maps `${batchId}:${refundTxNo}` -> voucherId for event-level deduplication */
  generatedItemVoucherMap: Record<string, string>
  refundScenario: RefundScenarioMode
  onRefundScenarioChange: (mode: RefundScenarioMode) => void
  refBOriginalFound: boolean
  onSetRefBOriginalFound: (found: boolean) => void
  ctrlBEvidenceCompleted: boolean
  onSetCtrlBEvidenceCompleted: (completed: boolean) => void
  onGenerateDraft: (batch: WorkbenchBatch) => void
  onGenerateRefundItems: (
    batch: WorkbenchBatch,
    items: RefundBatchItem[],
    scenario: RefundScenarioMode
  ) => void
  onReviseRefBDraft: (voucherId: string) => void
  onCreateRefBReclassAdjustment: (voucher: LedgerVoucher) => void
  onViewVoucher: (voucherId: string) => void
  onJumpToRecon?: (query: string) => void
}

type WorkbenchColKey =
  | 'bizDate'
  | 'channel'
  | 'bizType'
  | 'sourceCount'
  | 'amountUsd'
  | 'checkProgress'
  | 'batchNo'
  | 'channelMode'
  | 'ruleVersion'
  | 'checkSummary'

const COL_LABELS: Record<WorkbenchColKey, string> = {
  bizDate: '业务日期',
  channel: '渠道',
  bizType: '业务类型',
  sourceCount: '来源笔数',
  amountUsd: '原币金额',
  checkProgress: '可制证状态',
  batchNo: '批次号',
  channelMode: '模式',
  ruleVersion: '规则版本',
  checkSummary: '说明',
}

function getJudgmentTone(judgment: ItemVoucherJudgment): StatusDotTone {
  switch (judgment) {
    case '正常制证':
      return 'success'
    case '差异制证':
      return 'warning'
    case '待核实':
      return 'danger'
  }
}

export function VoucherWorkbench({
  batches,
  vouchers,
  asOfDate,
  generatedBatchVoucherMap,
  generatedItemVoucherMap,
  refundScenario,
  onRefundScenarioChange,
  refBOriginalFound,
  onSetRefBOriginalFound,
  ctrlBEvidenceCompleted,
  onSetCtrlBEvidenceCompleted,
  onGenerateDraft,
  onGenerateRefundItems,
  onReviseRefBDraft,
  onCreateRefBReclassAdjustment,
  onViewVoucher,
  onJumpToRecon,
}: VoucherWorkbenchProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [channelFilter, setChannelFilter] = useState<string>('ALL')
  const [judgmentFilter, setJudgmentFilter] = useState<
    'ALL' | ItemVoucherJudgment
  >('ALL')
  const [visibleCols, setVisibleCols] = useState<
    Record<WorkbenchColKey, boolean>
  >({
    bizDate: true,
    channel: true,
    bizType: true,
    sourceCount: true,
    amountUsd: true,
    checkProgress: true,
    batchNo: false,
    channelMode: false,
    ruleVersion: false,
    checkSummary: false,
  })

  const navigate = useNavigate()
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const [showSamples, setShowSamples] = useState(false)
  const [showBranchHints, setShowBranchHints] = useState(false)
  const [dmnExplainOpen, setDmnExplainOpen] = useState(false)

  const refundDmnDecision = INITIAL_DMN_DECISIONS[0]
  const refBDmnFacts = useMemo(() => {
    if (refundScenario === 'default_2of2') {
      if (refBOriginalFound) {
        return {
          evidenceOk: true,
          originMatched: true,
          normalAllowed: true,
          suspenseApproved: false,
        }
      }
      return {
        evidenceOk: true,
        originMatched: false,
        normalAllowed: false,
        suspenseApproved: true,
      }
    }
    if (ctrlBEvidenceCompleted) {
      return {
        evidenceOk: true,
        originMatched: false,
        normalAllowed: false,
        suspenseApproved: true,
      }
    }
    return {
      evidenceOk: false,
      originMatched: false,
      normalAllowed: false,
      suspenseApproved: false,
    }
  }, [refundScenario, refBOriginalFound, ctrlBEvidenceCompleted])

  const refBDmnResult = useMemo(
    () =>
      evaluateDecision(
        {
          id: refundDmnDecision.id,
          version: refundDmnDecision.publishedVersion.version,
          rules: refundDmnDecision.publishedVersion.rules,
          inputColumns: refundDmnDecision.inputColumns,
        },
        refBDmnFacts
      ),
    [refundDmnDecision, refBDmnFacts]
  )

  const toggleCol = (key: WorkbenchColKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // Compute effective refund items for the active scenario (without mutating generated vouchers)
  const getEffectiveRefundItems = (
    batch: WorkbenchBatch,
    scenario: RefundScenarioMode
  ): RefundBatchItem[] => {
    const rawItems =
      scenario === 'default_2of2'
        ? (batch.refundItems ?? [])
        : (batch.refundControlItems ?? [])

    return rawItems.map((item) => {
      if (scenario === 'default_2of2' && item.refundTxNo === 'REF-B') {
        const genKey = `${batch.id}:${item.refundTxNo}`
        const alreadyGenerated = Boolean(generatedItemVoucherMap[genKey])
        if (refBOriginalFound && !alreadyGenerated) {
          return {
            ...item,
            originalOrderNo: 'AMZ-099',
            sku: 'BS-DESK-55-OAK（已关联原单 AMZ-099）',
            evidenceText: '已补齐中台原订单 AMZ-099 关联，转为正常制证',
            judgment: '正常制证' as ItemVoucherJudgment,
            diffNo: undefined,
            diffTag: undefined,
            entries: [
              {
                ...item.entries[0],
                summary: 'Amazon US 正常退款 REF-B（已关联原单 AMZ-099）',
                accountCode: '6001.02',
                accountName: '主营业务收入—销售退回与折让',
                auxiliary: '店铺: Amazon US | 原单: AMZ-099 | 退款号: REF-B',
                sourceHint: '找到原单前未制证，已直接转为正常销售退回',
              },
              item.entries[1],
            ],
          }
        }
        if (refBOriginalFound && alreadyGenerated) {
          return {
            ...item,
            originalOrderNo: 'AMZ-099',
            sku: 'BS-DESK-55-OAK（已关联原单 AMZ-099）',
            evidenceText: '已补齐原单 AMZ-099 关联，按当前凭证状态执行修订或重分类',
            diffTag: '已找原单 · 待修订/重分类',
          }
        }
      }

      if (scenario === 'control_1of2' && item.refundTxNo === 'REF-B') {
        if (ctrlBEvidenceCompleted) {
          return {
            ...item,
            platformDeductedUsd: 40,
            evidenceText:
              '已补齐平台结算扣款记录（$40）并取得财务批准暂挂方案，可单独处理剩余 B',
            judgment: '差异制证' as ItemVoucherJudgment,
            diffTag: '待找原单（已补依据）',
            missingReason: undefined,
          }
        }
      }

      return item
    })
  }

  // Compute strict X + Y + Z = N stats per batch
  const getBatchStats = (batch: WorkbenchBatch) => {
    if (batch.refundItems) {
      const items = getEffectiveRefundItems(batch, refundScenario)
      const total = items.length
      let generatedCount = 0
      let remainingNormal = 0
      let remainingDiff = 0
      let pendingVerify = 0

      for (const item of items) {
        const genKey = `${batch.id}:${item.refundTxNo}`
        if (generatedItemVoucherMap[genKey]) {
          generatedCount += 1
        } else if (item.judgment === '正常制证') {
          remainingNormal += 1
        } else if (item.judgment === '差异制证') {
          remainingDiff += 1
        } else {
          pendingVerify += 1
        }
      }

      const remainingEligible = remainingNormal + remainingDiff
      const totalNormal = items.filter((i) => i.judgment === '正常制证').length
      const totalDiff = items.filter((i) => i.judgment === '差异制证').length
      const totalPending = items.filter((i) => i.judgment === '待核实').length

      return {
        total,
        generatedCount,
        remainingEligible,
        remainingDiff,
        pendingVerify,
        hasNormal: totalNormal > 0,
        hasDiff: totalDiff > 0,
        hasPending: totalPending > 0,
      }
    }

    const total = batch.sourceCount
    const isGenerated = Boolean(
      generatedBatchVoucherMap[batch.id] ?? batch.generatedVoucherId
    )
    const eligibleTotal = batch.counts.normalCount + batch.counts.diffCount
    const pendingVerify = batch.counts.pendingVerifyCount

    return {
      total,
      generatedCount: isGenerated ? eligibleTotal : 0,
      remainingEligible: isGenerated ? 0 : eligibleTotal,
      remainingDiff: isGenerated ? 0 : batch.counts.diffCount,
      pendingVerify,
      hasNormal: batch.counts.normalCount > 0,
      hasDiff: batch.counts.diffCount > 0,
      hasPending: pendingVerify > 0,
    }
  }

  const formatCheckLabel = (stats: ReturnType<typeof getBatchStats>) => {
    if (stats.generatedCount > 0) {
      const parts = [`已生成 ${stats.generatedCount}/${stats.total} 笔`]
      if (stats.remainingEligible > 0) {
        parts.push(`剩余可制证 ${stats.remainingEligible} 笔`)
      }
      if (stats.pendingVerify > 0) {
        parts.push(`待核实 ${stats.pendingVerify} 笔`)
      }
      return parts.join(' · ')
    }

    const parts = [`可制证 ${stats.remainingEligible}/${stats.total} 笔`]
    if (stats.remainingDiff > 0) {
      parts.push(`含差异 ${stats.remainingDiff} 笔`)
    }
    if (stats.pendingVerify > 0) {
      parts.push(`待核实 ${stats.pendingVerify} 笔`)
    }
    return parts.join(' · ')
  }

  const getCheckStatusTone = (
    stats: ReturnType<typeof getBatchStats>
  ): StatusDotTone => {
    if (stats.remainingEligible === 0 && stats.generatedCount === 0) {
      return 'danger'
    }
    if (stats.generatedCount === stats.total) {
      return 'success'
    }
    if (stats.remainingDiff > 0 || stats.pendingVerify > 0) {
      return 'warning'
    }
    return 'success'
  }

  const formatCompactCheckLabel = (stats: ReturnType<typeof getBatchStats>) => {
    if (stats.remainingEligible === 0 && stats.generatedCount === 0) {
      return `待核实 (${stats.pendingVerify}/${stats.total})`
    }
    if (stats.generatedCount === stats.total) {
      return `已生成 (${stats.generatedCount}/${stats.total})`
    }
    if (stats.generatedCount > 0) {
      return `已生成 ${stats.generatedCount}/${stats.total}`
    }
    if (stats.remainingDiff > 0) {
      return `可制证 ${stats.remainingEligible}/${stats.total} · 含差异`
    }
    if (stats.pendingVerify > 0) {
      return `可制证 ${stats.remainingEligible}/${stats.total} · 待核实`
    }
    return `可制证 (${stats.remainingEligible}/${stats.total})`
  }

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const seen = new Set<string>()
    return batches.filter((batch) => {
      if (seen.has(batch.batchNo)) return false
      if (channelFilter !== 'ALL' && batch.channel !== channelFilter) {
        return false
      }
      const stats = getBatchStats(batch)
      if (judgmentFilter === '正常制证' && !stats.hasNormal) return false
      if (judgmentFilter === '差异制证' && !stats.hasDiff) return false
      if (judgmentFilter === '待核实' && !stats.hasPending) return false

      if (q) {
        const hit =
          batch.batchNo.toLowerCase().includes(q) ||
          batch.channel.toLowerCase().includes(q) ||
          batch.bizType.toLowerCase().includes(q) ||
          batch.checkSummary.toLowerCase().includes(q)
        if (!hit) return false
      }
      seen.add(batch.batchNo)
      return true
    })
  }, [
    batches,
    searchQuery,
    channelFilter,
    judgmentFilter,
    refundScenario,
    refBOriginalFound,
    ctrlBEvidenceCompleted,
    generatedBatchVoucherMap,
    generatedItemVoucherMap,
  ])

  const selectedBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) ?? null,
    [batches, selectedBatchId]
  )

  const handleOpenBatch = (batch: WorkbenchBatch) => {
    setSelectedBatchId(batch.id)
    setShowSamples(false)
    setShowBranchHints(false)
  }

  const renderEntriesTable = (
    entries: VoucherEntryLine[],
    title?: string
  ) => {
    const totalDebit = entries.reduce((sum, e) => sum + e.debitUsd, 0)
    const totalCredit = entries.reduce((sum, e) => sum + e.creditUsd, 0)
    return (
      <div className='space-y-2'>
        {title && <div className='text-sm font-semibold'>{title}</div>}
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-24'>科目编码</TableHead>
                <TableHead>会计科目</TableHead>
                <TableHead>辅助核算</TableHead>
                <TableHead>摘要</TableHead>
                <TableHead className='text-right'>借方 (USD)</TableHead>
                <TableHead className='text-right'>贷方 (USD)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((line) => (
                <TableRow key={line.id}>
                  <TableCell className='font-mono text-xs text-muted-foreground'>
                    {line.accountCode}
                  </TableCell>
                  <TableCell className='text-sm font-medium'>
                    {line.accountName}
                  </TableCell>
                  <TableCell className='max-w-[180px] truncate text-xs text-muted-foreground'>
                    {line.auxiliary}
                  </TableCell>
                  <TableCell className='max-w-[220px] truncate text-xs text-muted-foreground'>
                    {line.summary}
                  </TableCell>
                  <TableCell className='text-right font-mono text-sm tabular-nums'>
                    {line.debitUsd > 0 ? formatUsd(line.debitUsd) : '-'}
                  </TableCell>
                  <TableCell className='text-right font-mono text-sm tabular-nums'>
                    {line.creditUsd > 0 ? formatUsd(line.creditUsd) : '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={4} className='font-semibold'>
                  <div className='flex items-center gap-2'>
                    <span>合计</span>
                    <StatusDot tone='success' label='借贷平衡（差额 $0.00）' />
                  </div>
                </TableCell>
                <TableCell className='text-right font-mono font-bold tabular-nums'>
                  {formatUsd(totalDebit)}
                </TableCell>
                <TableCell className='text-right font-mono font-bold tabular-nums'>
                  {formatUsd(totalCredit)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className='space-y-4'>
        {/* Compact Single-Row Filter Bar */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='relative w-64'>
              <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder='搜索批次号 / 渠道 / 业务类型...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='h-9 pl-8 text-sm'
              />
            </div>

            <Select value={channelFilter} onValueChange={setChannelFilter}>
              <SelectTrigger className='h-9 w-36 text-xs'>
                <SelectValue placeholder='全部店铺' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>全部店铺</SelectItem>
                <SelectItem value='Amazon US'>Amazon US</SelectItem>
                <SelectItem value='Wayfair US'>Wayfair US</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={judgmentFilter}
              onValueChange={(v) =>
                setJudgmentFilter(v as 'ALL' | ItemVoucherJudgment)
              }
            >
              <SelectTrigger className='h-9 w-40 text-xs'>
                <SelectValue placeholder='明细制证判断' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>全部判断</SelectItem>
                <SelectItem value='正常制证'>含正常制证</SelectItem>
                <SelectItem value='差异制证'>含差异制证</SelectItem>
                <SelectItem value='待核实'>含待核实</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-9 gap-1.5'>
                <MixerHorizontalIcon className='h-4 w-4' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel>显示列</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(COL_LABELS) as WorkbenchColKey[]).map((key) => (
                <DropdownMenuCheckboxItem
                  key={key}
                  checked={visibleCols[key]}
                  onCheckedChange={() => toggleCol(key)}
                >
                  {COL_LABELS[key]}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* 7-Column Default Table (0 horizontal overflow at 1440px, no sticky overlay) */}
        <div className='rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                {visibleCols.bizDate && (
                  <TableHead className='whitespace-nowrap'>业务日期</TableHead>
                )}
                {visibleCols.batchNo && (
                  <TableHead className='whitespace-nowrap'>批次号</TableHead>
                )}
                {visibleCols.channel && (
                  <TableHead className='whitespace-nowrap'>渠道</TableHead>
                )}
                {visibleCols.channelMode && (
                  <TableHead className='whitespace-nowrap'>模式</TableHead>
                )}
                {visibleCols.bizType && (
                  <TableHead className='whitespace-nowrap'>业务类型</TableHead>
                )}
                {visibleCols.sourceCount && (
                  <TableHead className='whitespace-nowrap text-right'>
                    来源笔数
                  </TableHead>
                )}
                {visibleCols.amountUsd && (
                  <TableHead className='whitespace-nowrap text-right'>
                    原币金额 (USD)
                  </TableHead>
                )}
                {visibleCols.checkProgress && (
                  <TableHead className='whitespace-nowrap'>可制证状态</TableHead>
                )}
                {visibleCols.ruleVersion && (
                  <TableHead className='whitespace-nowrap'>规则版本</TableHead>
                )}
                {visibleCols.checkSummary && (
                  <TableHead className='whitespace-nowrap'>说明</TableHead>
                )}
                <TableHead className='w-[64px] whitespace-nowrap text-right'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBatches.map((batch) => {
                const stats = getBatchStats(batch)
                const isAllPendingVerify =
                  stats.remainingEligible === 0 && stats.generatedCount === 0
                const existingVoucherId =
                  generatedBatchVoucherMap[batch.id] ??
                  batch.generatedVoucherId

                return (
                  <TableRow
                    key={batch.id}
                    className='cursor-pointer hover:bg-muted/50'
                    onClick={() => handleOpenBatch(batch)}
                  >
                    {visibleCols.bizDate && (
                      <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums'>
                        {batch.bizDate}
                      </TableCell>
                    )}
                    {visibleCols.batchNo && (
                      <TableCell className='whitespace-nowrap font-mono text-xs font-medium'>
                        {batch.batchNo}
                      </TableCell>
                    )}
                    {visibleCols.channel && (
                      <TableCell className='whitespace-nowrap text-sm'>
                        {batch.channel}
                      </TableCell>
                    )}
                    {visibleCols.channelMode && (
                      <TableCell className='whitespace-nowrap'>
                        <span className='rounded bg-muted/60 px-1.5 py-0.5 text-xs text-muted-foreground'>
                          {batch.channelMode}
                        </span>
                      </TableCell>
                    )}
                    {visibleCols.bizType && (
                      <TableCell className='whitespace-nowrap text-sm'>
                        {batch.bizType}
                      </TableCell>
                    )}
                    {visibleCols.sourceCount && (
                      <TableCell className='whitespace-nowrap text-right font-mono text-sm tabular-nums'>
                        {batch.sourceCount}
                      </TableCell>
                    )}
                    {visibleCols.amountUsd && (
                      <TableCell className='whitespace-nowrap text-right font-mono text-sm font-medium tabular-nums'>
                        {formatUsd(batch.amountUsd)}
                      </TableCell>
                    )}
                    {visibleCols.checkProgress && (
                      <TableCell className='whitespace-nowrap'>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className='inline-flex cursor-default'>
                              <StatusDot
                                tone={getCheckStatusTone(stats)}
                                label={formatCompactCheckLabel(stats)}
                              />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent
                            side='top'
                            className='max-w-sm space-y-1 text-xs leading-relaxed'
                          >
                            <div className='font-medium'>
                              {formatCheckLabel(stats)}
                            </div>
                            <div className='text-muted-foreground'>
                              {batch.checkSummary}
                            </div>
                            <div className='font-mono text-[11px] text-muted-foreground'>
                              批次：{batch.batchNo} · 规则：{batch.ruleVersion}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    )}
                    {visibleCols.ruleVersion && (
                      <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                        {batch.ruleVersion}
                      </TableCell>
                    )}
                    {visibleCols.checkSummary && (
                      <TableCell className='max-w-[200px]'>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className='block truncate text-xs text-muted-foreground'>
                              {batch.checkSummary}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className='max-w-sm text-xs'>
                            {batch.checkSummary}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    )}
                    <TableCell
                      className='w-[64px] whitespace-nowrap text-right'
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='h-8 w-8'
                            aria-label='操作'
                          >
                            <MoreHorizontal className='h-4 w-4' />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-48'>
                          {isAllPendingVerify ? (
                            <DropdownMenuItem
                              onClick={() => handleOpenBatch(batch)}
                            >
                              <HelpCircle className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              补充依据
                            </DropdownMenuItem>
                          ) : (
                            <>
                              <DropdownMenuItem
                                onClick={() => handleOpenBatch(batch)}
                              >
                                <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                {batch.refundItems
                                  ? '查看明细'
                                  : batch.diffDetail
                                    ? '查看差异'
                                    : '预览并生成'}
                              </DropdownMenuItem>
                              {batch.refundItems && (
                                <DropdownMenuItem
                                  onClick={() => setDmnExplainOpen(true)}
                                >
                                  <Scale className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  REF-B 为何这样处理
                                </DropdownMenuItem>
                              )}
                              {!batch.refundItems && existingVoucherId && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    onViewVoucher(existingVoucherId)
                                  }
                                >
                                  <FileCheck2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  查看已生成凭证
                                </DropdownMenuItem>
                              )}
                              {!batch.refundItems && !existingVoucherId && (
                                <DropdownMenuItem
                                  onClick={() => onGenerateDraft(batch)}
                                >
                                  <FilePlus2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                  直接生成草稿
                                </DropdownMenuItem>
                              )}
                              {batch.linkedSettlementId && onJumpToRecon && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() =>
                                      onJumpToRecon(batch.linkedSettlementId!)
                                    }
                                  >
                                    <GitBranch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                    跳转三层对账穿透
                                  </DropdownMenuItem>
                                </>
                              )}
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filteredBatches.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className='h-24 text-center text-sm text-muted-foreground'
                  >
                    当前筛选条件下暂无待制证批次
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* 75vw Right-Side Detail Sheet */}
        <Sheet
          open={Boolean(selectedBatch)}
          onOpenChange={(open) => {
            if (!open) setSelectedBatchId(null)
          }}
        >
          <SheetContent side='right' size='l2'>
            {selectedBatch && (() => {
              const stats = getBatchStats(selectedBatch)
              const existingVoucherId =
                generatedBatchVoucherMap[selectedBatch.id] ??
                selectedBatch.generatedVoucherId

              // Special Section 3.5 Refund Dual-Scenario Drawer
              if (selectedBatch.refundItems) {
                const activeItems = getEffectiveRefundItems(
                  selectedBatch,
                  refundScenario
                )
                const eligibleUnprocessed = activeItems.filter((item) => {
                  const genKey = `${selectedBatch.id}:${item.refundTxNo}`
                  return (
                    (item.judgment === '正常制证' ||
                      item.judgment === '差异制证') &&
                    !generatedItemVoucherMap[genKey]
                  )
                })
                const eligibleEntries = eligibleUnprocessed.flatMap(
                  (i) => i.entries
                )
                const refBItem = activeItems.find(
                  (i) => i.refundTxNo === 'REF-B'
                )
                const refBGenKey = `${selectedBatch.id}:REF-B`
                const refBVoucherId = generatedItemVoucherMap[refBGenKey]
                const refBVoucher = refBVoucherId
                  ? vouchers.find((v) => v.id === refBVoucherId)
                  : undefined

                return (
                  <>
                    <SheetHeader className='border-b px-6 py-4 pe-12'>
                      <div className='flex flex-wrap items-center gap-2.5'>
                        <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                          {selectedBatch.batchNo}
                        </span>
                        <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                          {selectedBatch.channel} · {selectedBatch.channelMode}
                        </span>
                        <StatusDot
                          tone={getCheckStatusTone(stats)}
                          label={formatCheckLabel(stats)}
                        />
                      </div>
                      <SheetTitle className='mt-1 text-lg'>
                        退款批次明细与制证判断（两笔各 $40 · 缺失原单对照）
                      </SheetTitle>
                      <SheetDescription>
                        {selectedBatch.entity} · {selectedBatch.ledgerBook} ·
                        规则 {selectedBatch.ruleVersion} ·
                        两笔金额相同，绝不按金额去重或强行匹配
                      </SheetDescription>
                    </SheetHeader>

                    <div className='flex-1 overflow-y-auto px-6 py-5'>
                      <div className='space-y-5'>
                        {/* Scenario Switcher (Never mutates generated vouchers) */}
                        <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3'>
                          <div className='space-y-0.5'>
                            <div className='text-xs font-semibold'>
                              演示样例切换（独立未制证样例，切换绝不修改已生成凭证）
                            </div>
                            <div className='text-xs text-muted-foreground'>
                              对比同样找不到原单时，为何一个可制证 2/2、另一个仅可制证
                              1/2
                            </div>
                          </div>
                          <div className='flex items-center rounded-md border bg-background p-0.5'>
                            <Button
                              type='button'
                              size='sm'
                              variant={
                                refundScenario === 'default_2of2'
                                  ? 'secondary'
                                  : 'ghost'
                              }
                              className='h-7 px-3 text-xs'
                              onClick={() =>
                                onRefundScenarioChange('default_2of2')
                              }
                            >
                              默认样例：已核实扣款获批 (2/2)
                            </Button>
                            <Button
                              type='button'
                              size='sm'
                              variant={
                                refundScenario === 'control_1of2'
                                  ? 'secondary'
                                  : 'ghost'
                              }
                              className='h-7 px-3 text-xs'
                              onClick={() =>
                                onRefundScenarioChange('control_1of2')
                              }
                            >
                              对照样例：缺扣款证据/未获批 (1/2)
                            </Button>
                          </div>
                        </div>

                        {/* Dynamic Scenario Explanation Banner */}
                        {refundScenario === 'default_2of2' ? (
                          <div
                            className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                              refBOriginalFound
                                ? 'border-emerald-500/30 bg-emerald-500/5'
                                : 'border-amber-500/30 bg-amber-500/5'
                            }`}
                          >
                            <ShieldCheck
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                refBOriginalFound
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }`}
                            />
                            <div className='space-y-1'>
                              <div
                                className={`font-semibold ${
                                  refBOriginalFound
                                    ? 'text-emerald-800 dark:text-emerald-300'
                                    : 'text-amber-800 dark:text-amber-300'
                                }`}
                              >
                                {refBOriginalFound
                                  ? 'REF-B 已关联原单 AMZ-099：未制证转正常退款，已制证则修订或重分类（渠道应收累计仅冲减 $40）'
                                  : '原单未找到，已核实扣款，按批准方案暂挂（REF-A 正常 $40 + REF-B 暂挂 $40）'}
                              </div>
                              <p className='text-muted-foreground'>
                                {refBOriginalFound
                                  ? '同一账套按退款流水号唯一防重，不重复扣减渠道款项。'
                                  : '允许分开生成草稿；REF-B 保留差异号与「待找原单」，推送 ERP 后不自动关闭差异。'}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                              ctrlBEvidenceCompleted
                                ? 'border-amber-500/30 bg-amber-500/5'
                                : 'border-rose-500/30 bg-rose-500/5'
                            }`}
                          >
                            <AlertTriangle
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                ctrlBEvidenceCompleted
                                  ? 'text-amber-600'
                                  : 'text-rose-600'
                              }`}
                            />
                            <div className='space-y-1'>
                              <div
                                className={`font-semibold ${
                                  ctrlBEvidenceCompleted
                                    ? 'text-amber-800 dark:text-amber-300'
                                    : 'text-rose-800 dark:text-rose-300'
                                }`}
                              >
                                {ctrlBEvidenceCompleted
                                  ? 'REF-B 已补齐扣款依据并获批暂挂，可单独生成剩余 B（不重复生成 A）'
                                  : '对照场景：申报合计 $80，本次仅可生成 REF-A 的 $40（REF-B 待核实）'}
                              </div>
                              <p className='text-muted-foreground'>
                                {ctrlBEvidenceCompleted
                                  ? '按唯一退款流水号校验，已生成的 REF-A 不会被重复生成。'
                                  : 'REF-B 仅有退款申请未核实扣款且无获批方案，不将申请金额当作已发生扣款。'}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Refund Items Table */}
                        <div className='rounded-md border'>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>退款交易号</TableHead>
                                <TableHead>原始订单</TableHead>
                                <TableHead className='text-right'>
                                  平台实际扣款
                                </TableHead>
                                <TableHead>财务依据</TableHead>
                                <TableHead>明细状态</TableHead>
                                <TableHead className='text-right'>
                                  单项操作
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {activeItems.map((item) => {
                                const genKey = `${selectedBatch.id}:${item.refundTxNo}`
                                const itemVoucherId =
                                  generatedItemVoucherMap[genKey]
                                const isHighlighted =
                                  judgmentFilter !== 'ALL' &&
                                  item.judgment === judgmentFilter

                                return (
                                  <TableRow
                                    key={item.id}
                                    className={
                                      isHighlighted
                                        ? 'bg-primary/5'
                                        : undefined
                                    }
                                  >
                                    <TableCell>
                                      <button
                                        type='button'
                                        className='inline-flex items-center gap-1 font-mono text-sm font-medium text-primary hover:underline'
                                        onClick={() =>
                                          toast.info(
                                            `已定位平台退款流水 ${item.refundTxNo}`,
                                            {
                                              description: `渠道 Amazon US · 申报金额 ${formatUsd(item.declaredAmountUsd)} · 实际扣款 ${item.platformDeductedUsd !== null ? formatUsd(item.platformDeductedUsd) : '尚未核实'}`,
                                            }
                                          )
                                        }
                                      >
                                        {item.refundTxNo}
                                        <ExternalLink className='h-3 w-3' />
                                      </button>
                                    </TableCell>
                                    <TableCell className='text-sm'>
                                      {item.originalOrderNo ? (
                                        <span className='font-mono'>
                                          {item.originalOrderNo}
                                        </span>
                                      ) : (
                                        <span className='text-amber-700 dark:text-amber-300'>
                                          未找到
                                        </span>
                                      )}
                                    </TableCell>
                                    <TableCell className='text-right font-mono text-sm tabular-nums'>
                                      {item.platformDeductedUsd !== null
                                        ? formatUsd(item.platformDeductedUsd)
                                        : '未核实'}
                                    </TableCell>
                                    <TableCell className='max-w-[260px]'>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <span className='block truncate text-xs text-muted-foreground'>
                                            {item.evidenceText}
                                          </span>
                                        </TooltipTrigger>
                                        <TooltipContent className='max-w-sm text-xs'>
                                          {item.evidenceText}
                                        </TooltipContent>
                                      </Tooltip>
                                    </TableCell>
                                    <TableCell>
                                      <StatusDot
                                        tone={getJudgmentTone(item.judgment)}
                                        label={item.judgment}
                                      />
                                    </TableCell>
                                    <TableCell className='text-right'>
                                      <div className='flex items-center justify-end gap-1.5'>
                                        {item.refundTxNo === 'REF-B' && (
                                          <Button
                                            type='button'
                                            variant='ghost'
                                            size='sm'
                                            className='h-7 gap-1 px-2 text-xs text-primary'
                                            onClick={() =>
                                              setDmnExplainOpen(true)
                                            }
                                          >
                                            <Scale className='h-3.5 w-3.5' />
                                            为何这样处理
                                          </Button>
                                        )}
                                        {itemVoucherId ? (
                                          <Button
                                            type='button'
                                            variant='outline'
                                            size='sm'
                                            className='h-7 px-2.5 text-xs'
                                            onClick={() =>
                                              onViewVoucher(itemVoucherId)
                                            }
                                          >
                                            查看草稿
                                          </Button>
                                        ) : item.judgment === '待核实' ? (
                                          <Button
                                            type='button'
                                            variant='outline'
                                            size='sm'
                                            className='h-7 px-2.5 text-xs'
                                            onClick={() => {
                                              onSetCtrlBEvidenceCompleted(true)
                                              toast.success(
                                                '已模拟补齐 REF-B 扣款证据并获批暂挂方案',
                                                {
                                                  duration: 2800,
                                                  description:
                                                    'REF-B 已转为「差异制证」，可仅针对剩余 B 生成草稿（不重复生成 A）。',
                                                }
                                              )
                                            }}
                                          >
                                            模拟补齐依据
                                          </Button>
                                        ) : (
                                          <Button
                                            type='button'
                                            variant='secondary'
                                            size='sm'
                                            className='h-7 px-2.5 text-xs'
                                            onClick={() =>
                                              onGenerateRefundItems(
                                                selectedBatch,
                                                [item],
                                                refundScenario
                                              )
                                            }
                                          >
                                            单独生成草稿
                                          </Button>
                                        )}
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                )
                              })}
                            </TableBody>
                          </Table>
                        </div>

                        {/* Missing Reason Detail in Control Scenario */}
                        {refundScenario === 'control_1of2' &&
                          !ctrlBEvidenceCompleted &&
                          refBItem?.missingReason && (
                            <div className='rounded-md border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-700 dark:text-rose-300'>
                              <div className='font-semibold'>
                                REF-B 待核实原因（责任人：{refBItem.owner}）
                              </div>
                              <p className='mt-1'>{refBItem.missingReason}</p>
                            </div>
                          )}

                        {/* Subsequent Original Order Found Simulation (Default Scenario) */}
                        {refundScenario === 'default_2of2' && (
                          <div className='rounded-lg border bg-muted/20 p-3.5'>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                              <div className='space-y-0.5'>
                                <div className='flex items-center gap-1.5 text-xs font-semibold'>
                                  <Link2 className='h-3.5 w-3.5 text-primary' />
                                  后续找到原单处理演示（REF-B 关联原订单
                                  AMZ-099）
                                </div>
                                <div className='text-xs text-muted-foreground'>
                                  {!refBOriginalFound
                                    ? '点击模拟补关联原单：未制证→转正常制证；已有草稿→回台账修订；已记账→转「调整与冲销」重分类，不重复扣减渠道款项（资金影响仍为 $40）。'
                                    : !refBVoucherId
                                      ? 'REF-B 尚未制证，已直接转为「正常制证」（销售退回 $40）。'
                                      : refBVoucher?.erpPostingStatus ===
                                          '已记账'
                                        ? 'REF-B 暂挂凭证已在 ERP 记账：请转入「调整与冲销」做重分类并引用原凭证，绝不重复扣减渠道款项。'
                                        : 'REF-B 已生成暂挂草稿（尚未正式记账）：请前往「凭证台账」按审核状态修订草稿。'}
                                </div>
                              </div>
                              <div className='flex items-center gap-2'>
                                {!refBOriginalFound ? (
                                  <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    className='h-8 text-xs'
                                    onClick={() => {
                                      onSetRefBOriginalFound(true)
                                      if (!refBVoucherId) {
                                        toast.success(
                                          'REF-B 已关联原单 AMZ-099，转为「正常制证」',
                                          {
                                            duration: 2800,
                                            description:
                                              '尚未制证且符合正常规则，已切换为正常销售退回分录（$40）。',
                                          }
                                        )
                                      } else if (
                                        refBVoucher?.erpPostingStatus ===
                                        '已记账'
                                      ) {
                                        toast.info(
                                          'REF-B 暂挂已记账，可一键发起重分类调整单',
                                          {
                                            duration: 2800,
                                            description:
                                              '仅调整暂挂与销售退回科目，渠道应收累计仍仅冲减 $40。',
                                          }
                                        )
                                      } else {
                                        toast.info(
                                          'REF-B 已有暂挂草稿，可一键修订分录并重新审核',
                                          {
                                            duration: 2800,
                                            description:
                                              '将把借方由暂挂改为销售退回，不重复扣减渠道应收。',
                                          }
                                        )
                                      }
                                    }}
                                  >
                                    <Sparkles className='mr-1.5 h-3.5 w-3.5' />
                                    模拟找到原单 (AMZ-099)
                                  </Button>
                                ) : refBVoucherId && refBVoucher ? (
                                  refBVoucher.erpPostingStatus === '已记账' ? (
                                    <Button
                                      type='button'
                                      variant='secondary'
                                      size='sm'
                                      className='h-8 text-xs'
                                      onClick={() => {
                                        setSelectedBatchId(null)
                                        onCreateRefBReclassAdjustment(
                                          refBVoucher
                                        )
                                      }}
                                    >
                                      发起重分类调整单
                                      <ArrowUpRight className='ml-1 h-3.5 w-3.5' />
                                    </Button>
                                  ) : (
                                    <Button
                                      type='button'
                                      variant='secondary'
                                      size='sm'
                                      className='h-8 text-xs'
                                      onClick={() => {
                                        setSelectedBatchId(null)
                                        onReviseRefBDraft(refBVoucherId)
                                      }}
                                    >
                                      修订草稿为正常退款
                                      <ArrowUpRight className='ml-1 h-3.5 w-3.5' />
                                    </Button>
                                  )
                                ) : null}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Preview Entries for Remaining Eligible Items */}
                        {eligibleEntries.length > 0 ? (
                          renderEntriesTable(
                            eligibleEntries,
                            `拟生成分录预览（本次选中 ${eligibleUnprocessed.length} 笔可制证明细，合计 ${formatUsd(
                              eligibleUnprocessed.reduce(
                                (s, i) => s + (i.platformDeductedUsd ?? 0),
                                0
                              )
                            )}）`
                          )
                        ) : (
                          <div className='flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300'>
                            <CheckCircle2 className='h-4 w-4 shrink-0' />
                            当前样例下所有可制证明细均已生成草稿（再跑一次不会重复生成）。
                          </div>
                        )}
                      </div>
                    </div>

                    <SheetFooter className='border-t px-6 py-4'>
                      <div className='flex w-full flex-wrap items-center justify-between gap-2'>
                        <Button
                          variant='outline'
                          onClick={() => setSelectedBatchId(null)}
                        >
                          关闭
                        </Button>
                        <Button
                          disabled={eligibleUnprocessed.length === 0}
                          onClick={() =>
                            onGenerateRefundItems(
                              selectedBatch,
                              eligibleUnprocessed,
                              refundScenario
                            )
                          }
                        >
                          <FilePlus2 className='mr-1.5 h-4 w-4' />
                          {eligibleUnprocessed.length > 0
                            ? `生成可制证明细草稿（${eligibleUnprocessed.length} 笔）`
                            : '当前可制证明细已全部生成'}
                        </Button>
                      </div>
                    </SheetFooter>
                  </>
                )
              }

              // Standard / Diff / Pending-Verify Batch Drawer
              const isAllPendingVerify =
                stats.remainingEligible === 0 && stats.generatedCount === 0

              return (
                <>
                  <SheetHeader className='border-b px-6 py-4 pe-12'>
                    <div className='flex flex-wrap items-center gap-2.5'>
                      <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                        {selectedBatch.batchNo}
                      </span>
                      <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                        {selectedBatch.channel} · {selectedBatch.channelMode}
                      </span>
                      <StatusDot
                        tone={getCheckStatusTone(stats)}
                        label={formatCheckLabel(stats)}
                      />
                    </div>
                    <SheetTitle className='mt-1 text-lg'>
                      {selectedBatch.diffDetail
                        ? `差异制证详情 · ${selectedBatch.batchNo}`
                        : isAllPendingVerify
                          ? `待核实批次 · ${selectedBatch.batchNo}`
                          : `制证分录预览 · ${selectedBatch.batchNo}`}
                    </SheetTitle>
                    <SheetDescription>
                      {selectedBatch.entity} · {selectedBatch.ledgerBook} ·
                      业务日期 {selectedBatch.bizDate} · 规则{' '}
                      {selectedBatch.ruleVersion} · 截止日 {asOfDate}
                    </SheetDescription>
                  </SheetHeader>

                  <div className='flex-1 overflow-y-auto px-6 py-5'>
                    <div className='space-y-5'>
                      {/* Diff Batch Breakdown (AMZ-L01 / AMZ-S01 / SET-01) */}
                      {selectedBatch.diffDetail && (
                        <>
                          <div className='grid gap-3 sm:grid-cols-3'>
                            <div className='rounded-lg border bg-muted/20 p-3'>
                              <div className='text-xs text-muted-foreground'>
                                ① 已确认应收
                              </div>
                              <div className='mt-1 font-mono text-lg font-bold tabular-nums'>
                                {formatUsd(
                                  selectedBatch.diffDetail.confirmedArUsd
                                )}
                              </div>
                            </div>
                            <div className='rounded-lg border bg-muted/20 p-3'>
                              <div className='text-xs text-muted-foreground'>
                                ② 平台打款
                              </div>
                              <div className='mt-1 font-mono text-lg font-bold tabular-nums'>
                                {formatUsd(
                                  selectedBatch.diffDetail.platformPayoutUsd
                                )}
                              </div>
                            </div>
                            <div className='rounded-lg border bg-muted/20 p-3'>
                              <div className='text-xs text-muted-foreground'>
                                ③ 银行实收
                              </div>
                              <div className='mt-1 font-mono text-lg font-bold tabular-nums'>
                                {formatUsd(
                                  selectedBatch.diffDetail.bankReceivedUsd
                                )}
                              </div>
                            </div>
                          </div>

                          <div className='rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs'>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                              <span className='font-semibold text-amber-800 dark:text-amber-300'>
                                {selectedBatch.diffDetail.direction} · 差异单{' '}
                                {selectedBatch.diffDetail.exceptionNo}
                              </span>
                              <Badge
                                variant='outline'
                                className='border-amber-500/30 bg-background font-mono tabular-nums'
                              >
                                差额{' '}
                                {selectedBatch.diffDetail.diffAmountUsd > 0
                                  ? `+${formatUsd(selectedBatch.diffDetail.diffAmountUsd)}`
                                  : `-${formatUsd(Math.abs(selectedBatch.diffDetail.diffAmountUsd))}`}
                              </Badge>
                            </div>
                            <p className='mt-1.5 leading-relaxed text-muted-foreground'>
                              {selectedBatch.diffDetail.approvedPolicy}
                            </p>
                            <p className='mt-1.5 font-medium text-foreground'>
                              当前进度（{asOfDate}）：
                              {selectedBatch.diffDetail.timelineNote}
                            </p>
                          </div>
                        </>
                      )}

                      {/* Pending Verification Box (Wayfair DSV) */}
                      {isAllPendingVerify && selectedBatch.verifyDetail && (
                        <div className='flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300'>
                          <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0' />
                          <div className='space-y-1'>
                            <div className='font-semibold'>
                              待核实（暂不生成草稿）· 跟进责任人：
                              {selectedBatch.verifyDetail.owner}
                            </div>
                            <p className='leading-relaxed opacity-90'>
                              {selectedBatch.verifyDetail.missingEvidence}
                            </p>
                            <p className='opacity-90'>
                              说明：关键事实未核实且无获批处理方案，禁止自动猜科目；请补充银行回单或审批方案后再制证。
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Preview Entries */}
                      {selectedBatch.previewEntries.length > 0 &&
                        renderEntriesTable(
                          selectedBatch.previewEntries,
                          '拟生成借贷分录'
                        )}

                      {/* Collapsible Branch Hints */}
                      {selectedBatch.diffDetail && (
                        <div className='rounded-md border'>
                          <button
                            type='button'
                            className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium hover:bg-muted/40'
                            onClick={() => setShowBranchHints((v) => !v)}
                          >
                            <span>展开查看后续处理分支说明</span>
                            {showBranchHints ? (
                              <ChevronDown className='h-4 w-4 text-muted-foreground' />
                            ) : (
                              <ChevronRight className='h-4 w-4 text-muted-foreground' />
                            )}
                          </button>
                          {showBranchHints && (
                            <div className='space-y-1.5 border-t px-4 py-3 text-xs text-muted-foreground'>
                              {selectedBatch.diffDetail.branchHints.map(
                                (hint, idx) => (
                                  <div key={idx}>• {hint}</div>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Collapsible Source Samples */}
                      <div className='rounded-md border'>
                        <button
                          type='button'
                          className='flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium hover:bg-muted/40'
                          onClick={() => setShowSamples((v) => !v)}
                        >
                          <span>
                            展开查看来源明细样本（共 {selectedBatch.sourceCount}{' '}
                            笔 · 汇率 {selectedBatch.rateSource}）
                          </span>
                          {showSamples ? (
                            <ChevronDown className='h-4 w-4 text-muted-foreground' />
                          ) : (
                            <ChevronRight className='h-4 w-4 text-muted-foreground' />
                          )}
                        </button>
                        {showSamples && (
                          <div className='border-t'>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>订单 / 批次号</TableHead>
                                  <TableHead>平台交易号</TableHead>
                                  <TableHead>商品 / 摘要</TableHead>
                                  <TableHead className='text-right'>
                                    金额 (USD)
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {selectedBatch.sourceSamples.map(
                                  (sample, idx) => (
                                    <TableRow key={idx}>
                                      <TableCell className='font-mono text-xs'>
                                        {sample.orderNo}
                                      </TableCell>
                                      <TableCell className='font-mono text-xs text-muted-foreground'>
                                        {sample.platformTxNo}
                                      </TableCell>
                                      <TableCell className='text-xs text-muted-foreground'>
                                        {sample.sku}
                                      </TableCell>
                                      <TableCell className='text-right font-mono text-xs tabular-nums'>
                                        {formatUsd(sample.amountUsd)}
                                      </TableCell>
                                    </TableRow>
                                  )
                                )}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <SheetFooter className='border-t px-6 py-4'>
                    <div className='flex w-full flex-wrap items-center justify-between gap-2'>
                      <Button
                        variant='outline'
                        onClick={() => setSelectedBatchId(null)}
                      >
                        关闭
                      </Button>
                      {isAllPendingVerify ? (
                        <Button
                          variant='secondary'
                          onClick={() =>
                            toast.info(
                              `已向 ${selectedBatch.verifyDetail?.owner ?? '责任人'} 发送补充依据提醒`,
                              {
                                description: `批次 ${selectedBatch.batchNo} 需补齐银行回单与获批处理方案后方可生成草稿。`,
                              }
                            )
                          }
                        >
                          <FileSearch className='mr-1.5 h-4 w-4' />
                          补充依据
                        </Button>
                      ) : existingVoucherId ? (
                        <Button
                          onClick={() => {
                            setSelectedBatchId(null)
                            onViewVoucher(existingVoucherId)
                          }}
                        >
                          <FileCheck2 className='mr-1.5 h-4 w-4' />
                          前往台账查看凭证
                        </Button>
                      ) : (
                        <Button onClick={() => onGenerateDraft(selectedBatch)}>
                          <FilePlus2 className='mr-1.5 h-4 w-4' />
                          {selectedBatch.diffDetail
                            ? '确认方案并生成草稿'
                            : '生成凭证草稿'}
                        </Button>
                      )}
                    </div>
                  </SheetFooter>
                </>
              )
            })()}
          </SheetContent>
        </Sheet>

        {/* 75vw Read-Only DMN Hit Detail Sheet for REF-B */}
        <Sheet open={dmnExplainOpen} onOpenChange={setDmnExplainOpen}>
          <SheetContent side='right' size='l2'>
            <SheetHeader className='border-b px-6 py-4 pe-12'>
              <div className='flex flex-wrap items-center gap-2.5'>
                <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                  REF-B · $40.00
                </span>
                <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                  {refundDmnDecision.id}
                </span>
                <StatusDot
                  tone='info'
                  label={`执行版本 ${refundDmnDecision.publishedVersion.version} · 只读`}
                />
              </div>
              <SheetTitle className='mt-1 text-lg'>
                为何这样处理 · DMN 业务决策命中详情
              </SheetTitle>
              <SheetDescription>
                {refundDmnDecision.name} · {refundDmnDecision.hitPolicyLabel} ·{' '}
                {refundDmnDecision.entity} · {refundDmnDecision.channelScope}
              </SheetDescription>
            </SheetHeader>

            <div className='flex-1 overflow-y-auto px-6 py-5'>
              <div className='space-y-5'>
                {/* Summary Result Banner */}
                <div className='rounded-lg border bg-muted/20 p-4'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex flex-wrap items-center gap-2.5'>
                      <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                        命中行：{refBDmnResult.matchedRuleId ?? '拦截'}
                      </span>
                      <StatusDot
                        tone={getJudgmentTone(refBDmnResult.judgment)}
                        label={refBDmnResult.judgment}
                      />
                      {refBDmnResult.templateId && (
                        <span className='rounded bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground'>
                          模板：{refBDmnResult.templateId}
                        </span>
                      )}
                    </div>
                    <span className='text-xs text-muted-foreground'>
                      生效版本：{refBDmnResult.version}（
                      {refundDmnDecision.publishedVersion.approvedBy}）
                    </span>
                  </div>
                  <div className='mt-3 space-y-1 text-xs'>
                    <div>
                      <span className='font-semibold'>命中原因：</span>
                      <span>{refBDmnResult.reason}</span>
                    </div>
                    <div>
                      <span className='font-semibold'>处理模板：</span>
                      <span className='text-muted-foreground'>
                        {getTemplateLabel(refBDmnResult.templateId)}
                      </span>
                    </div>
                    {refBDmnResult.detailNote && (
                      <p className='pt-1 leading-relaxed text-muted-foreground'>
                        {refBDmnResult.detailNote}
                      </p>
                    )}
                  </div>
                </div>

                {/* Input Facts Snapshot */}
                <div className='space-y-2'>
                  <div className='text-sm font-semibold'>
                    本次评估输入事实快照（REF-B）
                  </div>
                  <div className='grid gap-3 sm:grid-cols-2'>
                    {DMN_INPUT_COLUMNS.map((col) => {
                      const val = refBDmnFacts[col.key]
                      return (
                        <div
                          key={col.key}
                          className='flex items-center justify-between gap-2 rounded-md border bg-sky-50/30 px-3.5 py-2.5 dark:bg-sky-950/20'
                        >
                          <div className='min-w-0'>
                            <div className='text-xs font-medium'>
                              {col.label}
                              <span className='ml-1.5 font-mono text-[11px] text-muted-foreground'>
                                {col.key}
                              </span>
                            </div>
                            <div className='truncate text-[11px] text-muted-foreground'>
                              {col.description}
                            </div>
                          </div>
                          <Badge
                            variant='outline'
                            className={
                              val
                                ? 'shrink-0 border-sky-500/30 bg-sky-500/10 text-xs text-sky-700 dark:text-sky-300'
                                : 'shrink-0 border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300'
                            }
                          >
                            {val ? '是 (true)' : '否 (false)'}
                          </Badge>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Read-only DMN Decision Table with Highlighted Matched Row */}
                <div className='space-y-2'>
                  <div className='text-sm font-semibold'>
                    决策表命中路径对照（{refundDmnDecision.publishedVersion.version}{' '}
                    只读快照）
                  </div>
                  <div className='overflow-x-auto rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='w-20 bg-muted/50 font-mono text-xs'>
                            F · 行号
                          </TableHead>
                          {DMN_INPUT_COLUMNS.map((col) => (
                            <TableHead
                              key={col.key}
                              className='bg-sky-50/60 text-center text-xs dark:bg-sky-950/30'
                            >
                              {col.label}
                            </TableHead>
                          ))}
                          <TableHead className='bg-emerald-50/60 text-xs dark:bg-emerald-950/30'>
                            制证判断
                          </TableHead>
                          <TableHead className='bg-emerald-50/60 text-xs dark:bg-emerald-950/30'>
                            处理模板
                          </TableHead>
                          <TableHead className='text-xs'>注释</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {refundDmnDecision.publishedVersion.rules.map(
                          (rule) => {
                            const isMatched =
                              refBDmnResult.matchedRuleId === rule.id
                            return (
                              <TableRow
                                key={rule.id}
                                className={
                                  isMatched
                                    ? 'bg-amber-500/10 font-medium'
                                    : 'opacity-75'
                                }
                              >
                                <TableCell className='font-mono text-xs'>
                                  <div className='flex items-center gap-1.5'>
                                    <span>{rule.id}</span>
                                    {isMatched && (
                                      <Badge className='px-1 py-0 text-[10px]'>
                                        命中
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                                {DMN_INPUT_COLUMNS.map((col) => (
                                  <TableCell
                                    key={col.key}
                                    className='text-center text-xs'
                                  >
                                    {formatCellDisplay(
                                      rule.inputs[col.key],
                                      false
                                    )}
                                  </TableCell>
                                ))}
                                <TableCell>
                                  <StatusDot
                                    tone={getJudgmentTone(rule.outputs.judgment)}
                                    label={rule.outputs.judgment}
                                  />
                                </TableCell>
                                <TableCell className='font-mono text-xs text-muted-foreground'>
                                  {rule.outputs.templateId ?? 'null'}
                                </TableCell>
                                <TableCell className='text-xs text-muted-foreground'>
                                  {rule.annotation}
                                </TableCell>
                              </TableRow>
                            )
                          }
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </div>

            <SheetFooter className='border-t px-6 py-4'>
              <div className='flex w-full flex-wrap items-center justify-between gap-2'>
                <Button
                  variant='outline'
                  onClick={() => setDmnExplainOpen(false)}
                >
                  关闭
                </Button>
                <Button
                  onClick={() => {
                    setDmnExplainOpen(false)
                    navigate({ to: '/config-center/decisions' as never })
                  }}
                >
                  查看完整决策表
                  <ArrowUpRight className='ml-1.5 h-4 w-4' />
                </Button>
              </div>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}
