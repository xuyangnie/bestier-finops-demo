import { useMemo } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileWarning,
  Info,
  Scale,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { formatUsd } from '../utils'
import {
  type AdjustmentCase,
  type DemoAsOfDate,
  type LedgerVoucher,
  type RefundScenarioMode,
  type VoucherCenterTab,
  type WorkbenchBatch,
} from '../voucher-center-data'

export interface MonthEndSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asOfDate: DemoAsOfDate
  batches: WorkbenchBatch[]
  vouchers: LedgerVoucher[]
  adjustments: AdjustmentCase[]
  generatedBatchVoucherMap: Record<string, string>
  generatedItemVoucherMap: Record<string, string>
  refundScenario: RefundScenarioMode
  ctrlBEvidenceCompleted: boolean
  onJumpToTab: (tab: VoucherCenterTab, filterHint?: string) => void
}

type CheckStatus = '阻断' | '需说明' | '通过'

function getCheckStatusBadgeClass(status: CheckStatus): string {
  switch (status) {
    case '阻断':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '需说明':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '通过':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
  }
}

export function MonthEndSheet({
  open,
  onOpenChange,
  asOfDate,
  batches,
  vouchers,
  adjustments,
  generatedBatchVoucherMap,
  generatedItemVoucherMap,
  refundScenario,
  ctrlBEvidenceCompleted,
  onJumpToTab,
}: MonthEndSheetProps) {
  const checkResults = useMemo(() => {
    // ① 应制未制：按逐行明细计算，已生成的退款明细自动退出应制未制
    const pendingBatches = batches
      .map((b) => {
        if (b.refundItems) {
          const rawItems =
            refundScenario === 'default_2of2'
              ? b.refundItems
              : (b.refundControlItems ?? [])
          const remainingItems = rawItems.filter(
            (item) => !generatedItemVoucherMap[`${b.id}:${item.refundTxNo}`]
          )
          if (remainingItems.length === 0) return null
          const remainingAmount = remainingItems.reduce(
            (sum, i) => sum + i.declaredAmountUsd,
            0
          )
          const remainingPendingVerify = remainingItems.filter(
            (i) =>
              i.judgment === '待核实' &&
              !(
                refundScenario === 'control_1of2' &&
                i.refundTxNo === 'REF-B' &&
                ctrlBEvidenceCompleted
              )
          ).length
          return {
            ...b,
            amountUsd: remainingAmount,
            sourceCount: remainingItems.length,
            counts: {
              normalCount: remainingItems.filter(
                (i) => i.judgment === '正常制证'
              ).length,
              diffCount:
                remainingItems.length -
                remainingItems.filter((i) => i.judgment === '正常制证').length -
                remainingPendingVerify,
              pendingVerifyCount: remainingPendingVerify,
            },
          }
        }
        const alreadyGenerated = Boolean(
          b.generatedVoucherId || generatedBatchVoucherMap[b.id]
        )
        return alreadyGenerated ? null : b
      })
      .filter((b): b is WorkbenchBatch => b !== null)

    const blockedPendingBatches = pendingBatches.filter(
      (b) => b.counts.pendingVerifyCount > 0
    )
    const regularPendingBatches = pendingBatches.filter(
      (b) => b.counts.pendingVerifyCount === 0
    )

    const pendingUsdTotal = pendingBatches.reduce(
      (sum, b) => sum + (b.amountUsd ?? 0),
      0
    )
    const blockedUsdTotal = blockedPendingBatches.reduce(
      (sum, b) => sum + (b.amountUsd ?? 0),
      0
    )
    const regularUsdTotal = regularPendingBatches.reduce(
      (sum, b) => sum + (b.amountUsd ?? 0),
      0
    )

    const check1Status: CheckStatus =
      blockedPendingBatches.length > 0
        ? '阻断'
        : regularPendingBatches.length > 0
          ? '需说明'
          : '通过'

    // ② 凭证交付与记账闭环检查：覆盖 推送异常 / 草稿待审 / 已审核待推送 / ERP已创建待核实
    const deliveryIssueVouchers = vouchers.filter(
      (v) => v.deliveryStatus === '失败' || v.deliveryStatus === '结果未知'
    )
    const draftOrPendingAuditVouchers = vouchers.filter(
      (v) => v.platformStatus === '待审核' || v.platformStatus === '草稿'
    )
    const readyToPushVouchers = vouchers.filter(
      (v) => v.platformStatus === '已审核' && v.deliveryStatus === '未推送'
    )
    const createdUnverifiedVouchers = vouchers.filter(
      (v) => v.deliveryStatus === '已接收' && v.erpPostingStatus !== '已记账'
    )

    const check2Map = new Map<string, LedgerVoucher>()
    for (const v of [
      ...deliveryIssueVouchers,
      ...draftOrPendingAuditVouchers,
      ...readyToPushVouchers,
      ...createdUnverifiedVouchers,
    ]) {
      check2Map.set(v.id, v)
    }
    const check2Vouchers = Array.from(check2Map.values())
    const deliveryIssueUsdTotal = deliveryIssueVouchers.reduce(
      (sum, v) => sum + v.totalDebitUsd,
      0
    )
    const draftOrPendingUsdTotal = draftOrPendingAuditVouchers.reduce(
      (sum, v) => sum + v.totalDebitUsd,
      0
    )
    const readyOrUnverifiedUsdTotal = [
      ...readyToPushVouchers,
      ...createdUnverifiedVouchers,
    ].reduce((sum, v) => sum + v.totalDebitUsd, 0)

    const check2Status: CheckStatus =
      deliveryIssueVouchers.length > 0
        ? '阻断'
        : check2Vouchers.length > 0
          ? '需说明'
          : '通过'

    // ③ 未完成调整与未清差异（严格按方向分别汇总，绝不互相抵消）
    const openAdjustments = adjustments.filter((a) => a.status !== '已关闭')

    const openLongDiffs = openAdjustments.filter(
      (a) => a.direction === '未清暂收（多收）'
    )
    const openLongDiffUsd = openLongDiffs.reduce(
      (sum, a) => sum + Math.abs(a.deltaAmountUsd),
      0
    )

    const openShortDiffs = openAdjustments.filter(
      (a) => a.direction === '剩余应收（少收）'
    )
    const openShortDiffUsd = openShortDiffs.reduce(
      (sum, a) => sum + Math.abs(a.deltaAmountUsd),
      0
    )

    const pendingSupplementCases = openAdjustments.filter(
      (a) => a.category === '跨期补记'
    )
    const pendingSupplementUsd = pendingSupplementCases.reduce(
      (sum, a) => sum + Math.abs(a.deltaAmountUsd),
      0
    )

    const pendingReversalCases = openAdjustments.filter(
      (a) => a.category === '重复冲销'
    )
    const pendingReversalUsd = pendingReversalCases.reduce(
      (sum, a) => sum + Math.abs(a.deltaAmountUsd),
      0
    )

    const pendingApprovalCases = openAdjustments.filter(
      (a) =>
        a.status === '待审批' &&
        (a.category === '跨期补记' || a.category === '重复冲销')
    )

    const check3Status: CheckStatus =
      pendingApprovalCases.length > 0
        ? '阻断'
        : openLongDiffs.length > 0 ||
            openShortDiffs.length > 0 ||
            pendingSupplementCases.length > 0 ||
            pendingReversalCases.length > 0
          ? '需说明'
          : '通过'

    const overallStatus: CheckStatus =
      check1Status === '阻断' ||
      check2Status === '阻断' ||
      check3Status === '阻断'
        ? '阻断'
        : check1Status === '需说明' ||
            check2Status === '需说明' ||
            check3Status === '需说明'
          ? '需说明'
          : '通过'

    return {
      overallStatus,
      check1: {
        status: check1Status,
        pendingBatches,
        blockedPendingBatches,
        regularPendingBatches,
        pendingUsdTotal,
        blockedUsdTotal,
        regularUsdTotal,
      },
      check2: {
        status: check2Status,
        allVouchers: check2Vouchers,
        deliveryIssueVouchers,
        draftOrPendingAuditVouchers,
        readyToPushVouchers,
        createdUnverifiedVouchers,
        deliveryIssueUsdTotal,
        draftOrPendingUsdTotal,
        readyOrUnverifiedUsdTotal,
      },
      check3: {
        status: check3Status,
        openAdjustments,
        openLongDiffs,
        openLongDiffUsd,
        openShortDiffs,
        openShortDiffUsd,
        pendingSupplementCases,
        pendingSupplementUsd,
        pendingReversalCases,
        pendingReversalUsd,
        pendingApprovalCases,
      },
    }
  }, [
    batches,
    vouchers,
    adjustments,
    generatedBatchVoucherMap,
    generatedItemVoucherMap,
    refundScenario,
    ctrlBEvidenceCompleted,
  ])

  const handleJump = (tab: VoucherCenterTab, filterHint?: string) => {
    onOpenChange(false)
    onJumpToTab(tab, filterHint)
  }

  const handleExportMock = () => {
    toast.success('已模拟导出月结自查核对清单', {
      description: `账套：Bestier US LLC · 2026-02（截止日 ${asOfDate}），演示模式不生成本地文件`,
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'>
        {/* Header */}
        <SheetHeader className='border-b px-6 py-4 pe-12'>
          <div className='flex flex-wrap items-center gap-2'>
            <ClipboardCheck className='h-5 w-5 text-primary' />
            <SheetTitle className='text-base'>月结检查（业财平台自查）</SheetTitle>
            <Badge
              variant='outline'
              className={`text-xs font-medium ${getCheckStatusBadgeClass(checkResults.overallStatus)}`}
            >
              综合状态：{checkResults.overallStatus}
            </Badge>
          </div>
          <SheetDescription className='mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'>
            <span className='font-medium text-foreground'>
              Bestier US LLC · 美国电商主账套 · 2026-02
            </span>
            <span className='font-mono'>截止日：{asOfDate}</span>
          </SheetDescription>
        </SheetHeader>

        {/* Body */}
        <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
          {/* Disclaimer Banner */}
          <div className='flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200'>
            <Info className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
            <div className='leading-relaxed font-medium'>
              本检查仅代表业财平台范围内自查结果；每项清零≠ERP
              已结账，正式关账由财务 ERP 执行。
            </div>
          </div>

          {/* 3-Column Overview Strip */}
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
            <div className='rounded-lg border bg-card p-3.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs text-muted-foreground'>① 应制未制</span>
                <Badge
                  variant='outline'
                  className={`text-[11px] ${getCheckStatusBadgeClass(checkResults.check1.status)}`}
                >
                  {checkResults.check1.status}
                </Badge>
              </div>
              <div className='mt-1.5 font-mono text-lg font-semibold tabular-nums'>
                {checkResults.check1.pendingBatches.length} 批
              </div>
              <div className='mt-0.5 font-mono text-xs text-muted-foreground tabular-nums'>
                USD {formatUsd(checkResults.check1.pendingUsdTotal)}
              </div>
            </div>

            <div className='rounded-lg border bg-card p-3.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs text-muted-foreground'>
                  ② 推送异常 / 未审
                </span>
                <Badge
                  variant='outline'
                  className={`text-[11px] ${getCheckStatusBadgeClass(checkResults.check2.status)}`}
                >
                  {checkResults.check2.status}
                </Badge>
              </div>
              <div className='mt-1.5 font-mono text-lg font-semibold tabular-nums'>
                {checkResults.check2.allVouchers.length} 张
              </div>
              <div className='mt-0.5 text-xs text-muted-foreground'>
                推送异常 {checkResults.check2.deliveryIssueVouchers.length} ·
                草稿/待审 {checkResults.check2.draftOrPendingAuditVouchers.length}
              </div>
            </div>

            <div className='rounded-lg border bg-card p-3.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs text-muted-foreground'>
                  ③ 未完调整 / 未清差异
                </span>
                <Badge
                  variant='outline'
                  className={`text-[11px] ${getCheckStatusBadgeClass(checkResults.check3.status)}`}
                >
                  {checkResults.check3.status}
                </Badge>
              </div>
              <div className='mt-1.5 font-mono text-lg font-semibold tabular-nums'>
                {checkResults.check3.openAdjustments.length} 项
              </div>
              <div className='mt-0.5 text-xs text-muted-foreground'>
                分向列示，严禁多收/少收抵消
              </div>
            </div>
          </div>

          {/* Check ①: 应制未制 */}
          <div className='rounded-lg border bg-card'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
              <div className='flex items-center gap-2'>
                <FileWarning className='h-4 w-4 text-primary' />
                <span className='text-sm font-semibold'>① 应制未制检查</span>
                <Badge
                  variant='outline'
                  className={`text-[11px] ${getCheckStatusBadgeClass(checkResults.check1.status)}`}
                >
                  {checkResults.check1.status}
                </Badge>
              </div>
              <Button
                variant='outline'
                size='sm'
                className='h-7 gap-1 text-xs'
                onClick={() => handleJump('workbench')}
              >
                查看明细
                <ArrowUpRight className='h-3.5 w-3.5' />
              </Button>
            </div>
            <div className='space-y-3 p-4 text-xs'>
              <p className='text-muted-foreground'>
                统计口径：尚未生成凭证草稿且非「ERP 负责」的待处理业务批次（已排除由 ERP 库存核算模块直接制证的出库成本）。
              </p>
              <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
                <div className='flex items-center justify-between rounded-md border bg-muted/20 px-3 py-2.5'>
                  <div>
                    <div className='font-medium'>常规 / 差异可制证未制</div>
                    <div className='text-[11px] text-muted-foreground'>
                      可立即在工作台生成凭证草稿
                    </div>
                  </div>
                  <div className='text-right font-mono tabular-nums'>
                    <div className='font-semibold'>
                      {checkResults.check1.regularPendingBatches.length} 批
                    </div>
                    <div className='text-muted-foreground'>
                      USD {formatUsd(checkResults.check1.regularUsdTotal)}
                    </div>
                  </div>
                </div>
                <div className='flex items-center justify-between rounded-md border border-rose-500/25 bg-rose-500/5 px-3 py-2.5'>
                  <div>
                    <div className='font-medium text-rose-700 dark:text-rose-300'>
                      阻断未制（缺依据 / 部分阻断）
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      需补齐原单或扣款审批依据后方可制证
                    </div>
                  </div>
                  <div className='text-right font-mono tabular-nums'>
                    <div className='font-semibold text-rose-700 dark:text-rose-300'>
                      {checkResults.check1.blockedPendingBatches.length} 批
                    </div>
                    <div className='text-muted-foreground'>
                      USD {formatUsd(checkResults.check1.blockedUsdTotal)}
                    </div>
                  </div>
                </div>
              </div>

              {checkResults.check1.pendingBatches.length > 0 ? (
                <div className='space-y-1.5 pt-1'>
                  {checkResults.check1.pendingBatches.map((b) => (
                    <div
                      key={b.id}
                      className='flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-1.5'
                    >
                      <div className='flex items-center gap-2'>
                        <span className='font-mono font-medium'>
                          {b.batchNo}
                        </span>
                        <span className='text-muted-foreground'>
                          {b.channel} · {b.bizType}
                        </span>
                        <Badge
                          variant='outline'
                          className='px-1.5 py-0 text-[10px]'
                        >
                          {`可制证 ${b.counts.normalCount + b.counts.diffCount}/${b.sourceCount} 笔${
                            b.counts.pendingVerifyCount > 0
                              ? ` · 待核实 ${b.counts.pendingVerifyCount} 笔`
                              : b.counts.diffCount > 0
                                ? ` · 含差异 ${b.counts.diffCount} 笔`
                                : ''
                          }`}
                        </Badge>
                      </div>
                      <span className='font-mono tabular-nums'>
                        {b.amountUsd !== null
                          ? `USD ${formatUsd(b.amountUsd)}`
                          : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400'>
                  <CheckCircle2 className='h-4 w-4' />
                  全部应制业务批次均已生成凭证草稿。
                </div>
              )}
            </div>
          </div>

          {/* Check ②: 推送失败或回执未知 */}
          <div className='rounded-lg border bg-card'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
              <div className='flex items-center gap-2'>
                <Send className='h-4 w-4 text-primary' />
                <span className='text-sm font-semibold'>
                  ② 推送失败、回执未知及未审核凭证
                </span>
                <Badge
                  variant='outline'
                  className={`text-[11px] ${getCheckStatusBadgeClass(checkResults.check2.status)}`}
                >
                  {checkResults.check2.status}
                </Badge>
              </div>
              <Button
                variant='outline'
                size='sm'
                className='h-7 gap-1 text-xs'
                onClick={() => handleJump('ledger', 'all')}
              >
                查看全部未闭环
                <ArrowUpRight className='h-3.5 w-3.5' />
              </Button>
            </div>
            <div className='space-y-3 p-4 text-xs'>
              <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-3'>
                <button
                  type='button'
                  className='flex items-center justify-between rounded-md border border-rose-500/25 bg-rose-500/5 px-3 py-2.5 text-left hover:bg-rose-500/10'
                  onClick={() => handleJump('ledger', 'delivery_issue')}
                >
                  <div>
                    <div className='font-medium text-rose-700 dark:text-rose-300'>
                      推送失败 / 回执未知
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      须先按原请求号查询，禁止重推
                    </div>
                  </div>
                  <div className='text-right font-mono tabular-nums'>
                    <div className='font-semibold text-rose-700 dark:text-rose-300'>
                      {checkResults.check2.deliveryIssueVouchers.length} 张
                    </div>
                    <div className='text-muted-foreground'>
                      USD {formatUsd(checkResults.check2.deliveryIssueUsdTotal)}
                    </div>
                  </div>
                </button>
                <button
                  type='button'
                  className='flex items-center justify-between rounded-md border bg-muted/20 px-3 py-2.5 text-left hover:bg-muted/40'
                  onClick={() => handleJump('ledger', 'pending_review')}
                >
                  <div>
                    <div className='font-medium'>草稿 / 待审核</div>
                    <div className='text-[11px] text-muted-foreground'>
                      尚未完成平台审核
                    </div>
                  </div>
                  <div className='text-right font-mono tabular-nums'>
                    <div className='font-semibold'>
                      {checkResults.check2.draftOrPendingAuditVouchers.length} 张
                    </div>
                    <div className='text-muted-foreground'>
                      USD {formatUsd(checkResults.check2.draftOrPendingUsdTotal)}
                    </div>
                  </div>
                </button>
                <button
                  type='button'
                  className='flex items-center justify-between rounded-md border border-amber-500/25 bg-amber-500/5 px-3 py-2.5 text-left hover:bg-amber-500/10'
                  onClick={() => handleJump('ledger', 'all')}
                >
                  <div>
                    <div className='font-medium text-amber-800 dark:text-amber-300'>
                      待推送 / 待核实记账
                    </div>
                    <div className='text-[11px] text-muted-foreground'>
                      待推 {checkResults.check2.readyToPushVouchers.length} ·
                      已创建待核 {checkResults.check2.createdUnverifiedVouchers.length}
                    </div>
                  </div>
                  <div className='text-right font-mono tabular-nums'>
                    <div className='font-semibold text-amber-800 dark:text-amber-300'>
                      {checkResults.check2.readyToPushVouchers.length +
                        checkResults.check2.createdUnverifiedVouchers.length}{' '}
                      张
                    </div>
                    <div className='text-muted-foreground'>
                      USD{' '}
                      {formatUsd(
                        checkResults.check2.readyOrUnverifiedUsdTotal
                      )}
                    </div>
                  </div>
                </button>
              </div>

              {checkResults.check2.allVouchers.length > 0 ? (
                <div className='space-y-1.5 pt-1'>
                  {checkResults.check2.allVouchers.map((v) => (
                    <div
                      key={v.id}
                      className='flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-1.5'
                    >
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='font-mono font-medium'>
                          {v.voucherNo}
                        </span>
                        <Badge
                          variant='outline'
                          className='px-1.5 py-0 text-[10px]'
                        >
                          平台：{v.platformStatus}
                        </Badge>
                        <Badge
                          variant='outline'
                          className={`px-1.5 py-0 text-[10px] ${
                            v.deliveryStatus === '失败' ||
                            v.deliveryStatus === '结果未知'
                              ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                              : ''
                          }`}
                        >
                          推送：{v.deliveryStatus}
                        </Badge>
                      </div>
                      <span className='font-mono tabular-nums'>
                        USD {formatUsd(v.totalDebitUsd)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400'>
                  <CheckCircle2 className='h-4 w-4' />
                  无推送失败、回执未知或滞留草稿/待审核的凭证。
                </div>
              )}
            </div>
          </div>

          {/* Check ③: 未完成调整与未清差异（严格分向列示，不抵消） */}
          <div className='rounded-lg border bg-card'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
              <div className='flex items-center gap-2'>
                <Scale className='h-4 w-4 text-primary' />
                <span className='text-sm font-semibold'>
                  ③ 未完成调整与未清差异
                </span>
                <Badge
                  variant='outline'
                  className={`text-[11px] ${getCheckStatusBadgeClass(checkResults.check3.status)}`}
                >
                  {checkResults.check3.status}
                </Badge>
              </div>
              <Button
                variant='outline'
                size='sm'
                className='h-7 gap-1 text-xs'
                onClick={() => handleJump('adjustments')}
              >
                查看明细
                <ArrowUpRight className='h-3.5 w-3.5' />
              </Button>
            </div>
            <div className='space-y-2.5 p-4 text-xs'>
              <div className='flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                <AlertCircle className='h-3.5 w-3.5 shrink-0' />
                严格按资金方向分别列示：长款（多收暂收）与短款（剩余应收）绝不互相抵消。
              </div>

              {/* Row 1: 未清暂收（多收） */}
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5'>
                <div className='flex items-center gap-2'>
                  <Badge
                    variant='outline'
                    className='border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                  >
                    未清暂收（多收）
                  </Badge>
                  <span className='text-muted-foreground'>
                    单独列示，不与少收抵消（{checkResults.check3.openLongDiffs.length}{' '}
                    项未关闭）
                  </span>
                </div>
                <span className='font-mono text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-300'>
                  USD {formatUsd(checkResults.check3.openLongDiffUsd)}
                </span>
              </div>

              {/* Row 2: 剩余应收（少收） */}
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-500/25 bg-blue-500/5 px-3.5 py-2.5'>
                <div className='flex items-center gap-2'>
                  <Badge
                    variant='outline'
                    className='border-blue-500/30 bg-blue-500/10 text-[11px] text-blue-700 dark:text-blue-300'
                  >
                    剩余应收（少收）
                  </Badge>
                  <span className='text-muted-foreground'>
                    单独列示，不与多收抵消（{checkResults.check3.openShortDiffs.length}{' '}
                    项未关闭）
                  </span>
                </div>
                <span className='font-mono text-sm font-semibold text-blue-700 tabular-nums dark:text-blue-300'>
                  USD {formatUsd(checkResults.check3.openShortDiffUsd)}
                </span>
              </div>

              {/* Row 3: 待审批跨期补记 / 重复冲销 */}
              <div className='flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge
                    variant='outline'
                    className='border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300'
                  >
                    待审批跨期补记 / 重复冲销
                  </Badge>
                  <span className='text-muted-foreground'>
                    待审批 {checkResults.check3.pendingApprovalCases.length} 笔
                  </span>
                </div>
                <div className='flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums'>
                  <span>
                    跨期补记 {checkResults.check3.pendingSupplementCases.length}{' '}
                    笔（USD{' '}
                    {formatUsd(checkResults.check3.pendingSupplementUsd)}）
                  </span>
                  <span className='text-muted-foreground'>|</span>
                  <span>
                    重复冲销 {checkResults.check3.pendingReversalCases.length}{' '}
                    笔（USD{' '}
                    {formatUsd(checkResults.check3.pendingReversalUsd)}）
                  </span>
                </div>
              </div>

              {checkResults.check3.openAdjustments.length === 0 && (
                <div className='flex items-center gap-1.5 pt-1 text-emerald-700 dark:text-emerald-400'>
                  <CheckCircle2 className='h-4 w-4' />
                  当前截止日下无未完成调整与未清差异。
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <SheetFooter className='border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
            <AlertTriangle className='h-3.5 w-3.5 text-amber-500' />
            <span>导出仅为演示模拟，不生成本地文件</span>
          </div>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='gap-1.5'
              onClick={handleExportMock}
            >
              <Download className='h-3.5 w-3.5' />
              核对清单导出
            </Button>
            <Button size='sm' onClick={() => onOpenChange(false)}>
              关闭
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
