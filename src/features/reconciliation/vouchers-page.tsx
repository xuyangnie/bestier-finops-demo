import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Building2,
  CalendarCheck2,
  FileSpreadsheet,
  GitCompareArrows,
  HelpCircle,
  Layers,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { StatusDot } from '@/components/ui/status-dot'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BusinessFlowMoreButton } from '@/features/business-flow/flow-sheet'
import { MonthEndSheet } from './components/month-end-sheet'
import { ReconDatePicker, formatYmd } from './components/recon-date-picker'
import { VoucherAdjustments } from './components/voucher-adjustments'
import { VoucherLedger } from './components/voucher-ledger'
import { VoucherWorkbench } from './components/voucher-workbench'
import {
  CURRENT_LEDGER_CONTEXT,
  DEMO_VOUCHER_DATES,
  buildInitialAdjustments,
  buildInitialLedgerVouchers,
  buildInitialWorkbenchBatches,
  type AdjustmentCase,
  type DemoAsOfDate,
  type LedgerVoucher,
  type RefundBatchItem,
  type RefundScenarioMode,
  type VoucherCenterTab,
  type WorkbenchBatch,
} from './voucher-center-data'

function resolveDemoAsOfDate(date: Date): DemoAsOfDate {
  const ymd = formatYmd(date)
  if (ymd >= '2026-02-20') return '2026-02-20'
  if (ymd === '2026-02-19') return '2026-02-19'
  return '2026-02-18'
}

export function VouchersPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<VoucherCenterTab>('workbench')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2026, 1, 18))
  const [monthEndOpen, setMonthEndOpen] = useState(false)

  const asOfDate = useMemo(
    () => resolveDemoAsOfDate(selectedDate),
    [selectedDate]
  )

  // State keyed by demo date so switching 02-18 / 02-19 / 02-20 cleanly shows 3-day evolution
  const [batchesByDate, setBatchesByDate] = useState<
    Record<DemoAsOfDate, WorkbenchBatch[]>
  >(() => ({
    '2026-02-18': buildInitialWorkbenchBatches('2026-02-18'),
    '2026-02-19': buildInitialWorkbenchBatches('2026-02-19'),
    '2026-02-20': buildInitialWorkbenchBatches('2026-02-20'),
  }))

  const [vouchersByDate, setVouchersByDate] = useState<
    Record<DemoAsOfDate, LedgerVoucher[]>
  >(() => ({
    '2026-02-18': buildInitialLedgerVouchers('2026-02-18'),
    '2026-02-19': buildInitialLedgerVouchers('2026-02-19'),
    '2026-02-20': buildInitialLedgerVouchers('2026-02-20'),
  }))

  const [adjustmentsByDate, setAdjustmentsByDate] = useState<
    Record<DemoAsOfDate, AdjustmentCase[]>
  >(() => ({
    '2026-02-18': buildInitialAdjustments('2026-02-18'),
    '2026-02-19': buildInitialAdjustments('2026-02-19'),
    '2026-02-20': buildInitialAdjustments('2026-02-20'),
  }))

  const [generatedMapByDate, setGeneratedMapByDate] = useState<
    Record<DemoAsOfDate, Record<string, string>>
  >({
    '2026-02-18': {
      'bat-amz-l01': 'vch-l01-day1',
      'bat-amz-s01': 'vch-s01-day1',
    },
    '2026-02-19': {
      'bat-amz-l01': 'vch-l01-day1',
      'bat-amz-s01': 'vch-s01-day1',
    },
    '2026-02-20': {
      'bat-amz-l01': 'vch-l01-day1',
      'bat-amz-s01': 'vch-s01-day1',
    },
  })

  const [generatedItemMapByDate, setGeneratedItemMapByDate] = useState<
    Record<DemoAsOfDate, Record<string, string>>
  >({
    '2026-02-18': {},
    '2026-02-19': {},
    '2026-02-20': {},
  })

  const [refundScenario, setRefundScenario] =
    useState<RefundScenarioMode>('default_2of2')
  const [refBOriginalFound, setRefBOriginalFound] = useState(false)
  const [ctrlBEvidenceCompleted, setCtrlBEvidenceCompleted] = useState(false)

  const [selectedVoucherId, setSelectedVoucherId] = useState<string | null>(
    null
  )
  const [ledgerFilterOverride, setLedgerFilterOverride] = useState<
    'all' | 'pending_review' | 'delivery_issue' | 'posted' | undefined
  >(undefined)

  const batches = batchesByDate[asOfDate]
  const vouchers = vouchersByDate[asOfDate]
  const adjustments = adjustmentsByDate[asOfDate]
  const generatedBatchVoucherMap = generatedMapByDate[asOfDate]
  const generatedItemVoucherMap = generatedItemMapByDate[asOfDate]

  // Dynamic counts for tabs & month-end badge (unified event key: batchId:refundTxNo)
  const pendingWorkbenchCount = useMemo(
    () =>
      batches.filter((b) => {
        if (b.refundItems) {
          const items =
            refundScenario === 'default_2of2'
              ? b.refundItems
              : (b.refundControlItems ?? [])
          const allDone = items.every((i) =>
            Boolean(generatedItemVoucherMap[`${b.id}:${i.refundTxNo}`])
          )
          return !allDone
        }
        return !generatedBatchVoucherMap[b.id] && !b.generatedVoucherId
      }).length,
    [batches, generatedBatchVoucherMap, generatedItemVoucherMap, refundScenario]
  )

  const ledgerActionableCount = useMemo(
    () =>
      vouchers.filter(
        (v) =>
          v.deliveryStatus === '结果未知' ||
          v.deliveryStatus === '失败' ||
          v.platformStatus === '草稿' ||
          v.platformStatus === '待审核' ||
          (v.platformStatus === '已审核' && v.deliveryStatus === '未推送') ||
          (v.deliveryStatus === '已接收' && v.erpPostingStatus !== '已记账')
      ).length,
    [vouchers]
  )

  const openAdjustmentsCount = useMemo(
    () => adjustments.filter((a) => a.status !== '已关闭').length,
    [adjustments]
  )

  const monthEndIssueCategories =
    (pendingWorkbenchCount > 0 ? 1 : 0) +
    (ledgerActionableCount > 0 ? 1 : 0) +
    (openAdjustmentsCount > 0 ? 1 : 0)

  const handleGenerateDraft = (batch: WorkbenchBatch) => {
    const existingId =
      generatedBatchVoucherMap[batch.id] ?? batch.generatedVoucherId
    if (existingId) {
      toast.info('幂等防重：该批次已生成凭证草稿，已为你定位到已有草稿', {
        description: `批次 ${batch.batchNo} 不可重复入账。`,
      })
      setActiveTab('ledger')
      setSelectedVoucherId(existingId)
      return
    }

    if (
      batch.counts.normalCount + batch.counts.diffCount === 0
    ) {
      toast.error(`批次 ${batch.batchNo} 当前全部待核实，暂不可生成草稿`)
      return
    }

    const newId = `vch-gen-${batch.id}-${Date.now().toString().slice(-4)}`
    const newVoucherNo = `VCH-${batch.bizDate.replace(/-/g, '')}-${String(
      vouchers.length + 10
    ).padStart(3, '0')}`
    const totalDebit = batch.previewEntries.reduce(
      (sum, line) => sum + line.debitUsd,
      0
    )
    const totalCredit = batch.previewEntries.reduce(
      (sum, line) => sum + line.creditUsd,
      0
    )

    const newVoucher: LedgerVoucher = {
      id: newId,
      voucherNo: newVoucherNo,
      bizDate: batch.bizDate,
      postingDate: batch.bizDate,
      period: '2026-02',
      entity: batch.entity,
      ledgerBook: batch.ledgerBook,
      channel: batch.channel,
      channelMode: batch.channelMode,
      voucherType:
        batch.bizType === '销售'
          ? '销售汇总'
          : batch.bizType === '结算回款'
            ? '结算回款'
            : batch.diffDetail?.direction.includes('多收')
              ? '回款核销（长款暂收）'
              : '回款核销（短款实收）',
      summary: batch.previewSummary,
      currency: 'USD',
      totalDebitUsd: totalDebit,
      totalCreditUsd: totalCredit,
      exchangeRate: batch.exchangeRate,
      rateSource: batch.rateSource,
      ruleVersion: batch.ruleVersion,
      platformStatus: '草稿',
      deliveryStatus: '未推送',
      erpPostingStatus: '未确认',
      periodStatus: '开放',
      sourceBatchNo: batch.batchNo,
      sourceDocRefs: [batch.batchNo, ...(batch.linkedSettlementId ? [batch.linkedSettlementId] : [])],
      relatedExceptionNo: batch.diffDetail?.exceptionNo,
      diffStatus: batch.diffDetail
        ? batch.diffDetail.direction.includes('争议')
          ? '申诉中'
          : '待查'
        : undefined,
      openDiffAmountUsd: batch.diffDetail
        ? Math.abs(batch.diffDetail.diffAmountUsd)
        : undefined,
      openDiffDirection: batch.diffDetail
        ? batch.diffDetail.direction.includes('多收')
          ? '多收暂收'
          : batch.diffDetail.direction.includes('争议')
            ? '争议扣款'
            : '剩余应收'
        : undefined,
      entries: batch.previewEntries,
      evidences: [
        {
          id: `ev-${newId}-1`,
          type: '订单清单',
          name: `${batch.batchNo}-source-list.csv（${batch.sourceCount} 笔）`,
          refNo: batch.batchNo,
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: `fl-${newId}-1`,
          time: `${asOfDate} 14:05:12`,
          actor: '财务数据 PM',
          action: '生成凭证草稿',
          detail: `由工作台批次 ${batch.batchNo} 生成（规则 ${batch.ruleVersion}），待平台审核后方可推送 ERP`,
        },
      ],
      sourceSamples: batch.sourceSamples,
    }

    setVouchersByDate((prev) => ({
      ...prev,
      [asOfDate]: [newVoucher, ...prev[asOfDate]],
    }))
    setGeneratedMapByDate((prev) => ({
      ...prev,
      [asOfDate]: {
        ...prev[asOfDate],
        [batch.id]: newId,
      },
    }))
    setBatchesByDate((prev) => ({
      ...prev,
      [asOfDate]: prev[asOfDate].map((item) =>
        item.id === batch.id ? { ...item, generatedVoucherId: newId } : item
      ),
    }))

    toast.success(`已生成凭证草稿 ${newVoucherNo}`, {
      description:
        '已通过事实依据、借贷平衡与期间校验；请前往「凭证台账」完成平台审核与异步推送。',
    })
  }

  const handleGenerateRefundItems = (
    batch: WorkbenchBatch,
    items: RefundBatchItem[],
    _scenario: RefundScenarioMode
  ) => {
    // Business-event deduplication key: batchId:refundTxNo (never keyed by demo scenario)
    const freshItems = items.filter(
      (item) =>
        !generatedItemVoucherMap[`${batch.id}:${item.refundTxNo}`] &&
        (item.judgment === '正常制证' || item.judgment === '差异制证')
    )

    if (freshItems.length === 0) {
      toast.info('幂等防重：所选退款流水已生成有效草稿，同一账套不可重复生成')
      return
    }

    const createdVouchers: LedgerVoucher[] = []
    const itemMapUpdates: Record<string, string> = {}

    freshItems.forEach((item, idx) => {
      const eventKey = `${batch.id}:${item.refundTxNo}`
      const newId = `vch-ref-${item.refundTxNo.toLowerCase()}-${Date.now().toString().slice(-4)}-${idx}`
      const newVoucherNo = `VCH-20260218-${item.refundTxNo}`
      const totalDebit = item.entries.reduce((s, l) => s + l.debitUsd, 0)
      const totalCredit = item.entries.reduce((s, l) => s + l.creditUsd, 0)

      itemMapUpdates[eventKey] = newId

      createdVouchers.push({
        id: newId,
        voucherNo: newVoucherNo,
        bizDate: batch.bizDate,
        postingDate: batch.bizDate,
        period: '2026-02',
        entity: batch.entity,
        ledgerBook: batch.ledgerBook,
        channel: batch.channel,
        channelMode: batch.channelMode,
        voucherType:
          item.judgment === '差异制证' ? '退款暂挂（待找原单）' : '销售退款',
        summary:
          item.judgment === '差异制证'
            ? `Amazon US 退款 ${item.refundTxNo} 暂挂待找原单（已核实扣款 $${totalDebit}，保留差异跟踪）`
            : `Amazon US 正常退款 ${item.refundTxNo}（关联原单 ${item.originalOrderNo ?? '已补齐'}，$${totalDebit}）`,
        currency: 'USD',
        totalDebitUsd: totalDebit,
        totalCreditUsd: totalCredit,
        exchangeRate: batch.exchangeRate,
        rateSource: batch.rateSource,
        ruleVersion: batch.ruleVersion,
        platformStatus: '草稿',
        deliveryStatus: '未推送',
        erpPostingStatus: '未确认',
        periodStatus: '开放',
        sourceBatchNo: batch.batchNo,
        sourceDocRefs: [
          batch.batchNo,
          item.refundTxNo,
          ...(item.originalOrderNo ? [item.originalOrderNo] : []),
        ],
        relatedExceptionNo: item.diffNo,
        diffStatus: item.judgment === '差异制证' ? '待查' : undefined,
        openDiffAmountUsd: item.judgment === '差异制证' ? totalDebit : undefined,
        openDiffDirection:
          item.judgment === '差异制证' ? '争议扣款' : undefined,
        entries: item.entries,
        evidences: [
          {
            id: `ev-${newId}-1`,
            type: '平台结算单',
            name: `Amazon-Refund-${item.refundTxNo}.csv`,
            refNo: item.refundTxNo,
            status: '齐备',
          },
        ],
        flowLogs: [
          {
            id: `fl-${newId}-1`,
            time: `${asOfDate} 14:20:00`,
            actor: '财务数据 PM',
            action: '生成退款草稿',
            detail: `按唯一事件键 ${eventKey}（${item.judgment}）生成，同一账套内不重复入账`,
          },
        ],
        sourceSamples: [
          {
            orderNo: item.originalOrderNo ?? '（未找到原单）',
            platformTxNo: item.refundTxNo,
            sku: item.sku,
            amountUsd: totalDebit,
            status: item.originalOrderNo ? '正常' : '缺失原单',
          },
        ],
      })
    })

    setVouchersByDate((prev) => ({
      ...prev,
      [asOfDate]: [...createdVouchers, ...prev[asOfDate]],
    }))
    setGeneratedItemMapByDate((prev) => ({
      ...prev,
      [asOfDate]: {
        ...prev[asOfDate],
        ...itemMapUpdates,
      },
    }))

    toast.success(
      `已生成 ${createdVouchers.length} 张退款凭证草稿（${createdVouchers.map((v) => v.voucherNo).join('、')}）`,
      {
        duration: 2800,
        description:
          '各笔按独立退款流水号唯一生成；如有暂挂差异单，推送 ERP 后仍不自动关闭差异。',
      }
    )
  }

  const handleReviseRefBDraft = (voucherId: string) => {
    setVouchersByDate((prev) => ({
      ...prev,
      [asOfDate]: prev[asOfDate].map((v) => {
        if (v.id !== voucherId) return v
        return {
          ...v,
          voucherType: '销售退款',
          summary:
            'Amazon US 正常退款 REF-B（已补关联原单 AMZ-099，由暂挂修订为销售退回 $40）',
          platformStatus: '草稿',
          diffStatus: '已关闭',
          openDiffAmountUsd: 0,
          sourceDocRefs: Array.from(new Set([...v.sourceDocRefs, 'AMZ-099'])),
          entries: v.entries.map((line, idx) =>
            idx === 0
              ? {
                  ...line,
                  accountCode: '6001.02',
                  accountName: '主营业务收入—销售退回与折让',
                  auxiliary: '店铺: Amazon US | 原单: AMZ-099 | 退款号: REF-B',
                  summary:
                    'Amazon US 正常退款 REF-B（修订自暂挂，原单 AMZ-099）',
                  sourceHint: '修订同一张草稿，不重复扣减渠道款项',
                }
              : line
          ),
          flowLogs: [
            ...v.flowLogs,
            {
              id: `fl-revise-${Date.now()}`,
              time: `${asOfDate} 15:30:00`,
              actor: '应收会计 · 陈明',
              action: '按原单 AMZ-099 修订草稿分录',
              detail:
                '借方由 1221.08（暂挂）修订为 6001.02（销售退回），贷方渠道应收保持 $40 不变，重置为草稿待重新审核',
            },
          ],
        }
      }),
    }))
    setActiveTab('ledger')
    setSelectedVoucherId(voucherId)
    toast.success('已按原单 AMZ-099 修订 REF-B 草稿分录', {
      duration: 2800,
      description: '已将暂挂科目改回销售退回，未重复扣减渠道应收，请重新审核。',
    })
  }

  const handleCreateRefBReclassAdjustment = (voucher: LedgerVoucher) => {
    const existing = adjustments.find(
      (a) => a.originalVoucherNo === voucher.voucherNo && a.category === '退款重分类'
    )
    if (existing) {
      setActiveTab('adjustments')
      toast.info(`已定位到退款重分类调整单 ${existing.adjustmentNo}`, {
        duration: 2600,
      })
      return
    }

    const newAdj: AdjustmentCase = {
      id: `adj-refb-reclass-${Date.now().toString().slice(-4)}`,
      adjustmentNo: 'ADJ-202602-REFB',
      category: '退款重分类',
      originalVoucherNo: voucher.voucherNo,
      originalPeriod: voucher.period,
      originalPeriodStatus: voucher.periodStatus,
      targetPeriod: CURRENT_LEDGER_CONTEXT.period,
      channel: voucher.channel,
      reason:
        'REF-B 暂挂已记账，现已找到原订单 AMZ-099：仅将暂挂重分类至销售退回，不重复扣减渠道款项（退款资金影响仍为 $40）',
      proposedAction: '本期补记差额',
      originalAmountUsd: 40,
      revisedAmountUsd: 40,
      deltaAmountUsd: 40,
      direction: '补记费用',
      status: '待审批',
      owner: '应收会计 · 陈明',
      exceptionNo: voucher.relatedExceptionNo,
      evidenceSummary:
        '已补齐原订单 AMZ-099 关联与退款流水 REF-B，引用原暂挂凭证 ' +
        voucher.voucherNo,
      approvalRequirement:
        '仅调整暂挂与销售退回科目，渠道应收累计仅冲减 $40，审批后生成重分类草稿',
      linkedVoucherNos: [voucher.voucherNo],
      originalEntries: voucher.entries,
      proposedEntries: [
        {
          id: 'refb-rc-1',
          summary: 'REF-B 找到原单 AMZ-099，重分类确认销售退回',
          accountCode: '6001.02',
          accountName: '主营业务收入—销售退回与折让',
          auxiliary: '店铺: Amazon US | 原单: AMZ-099 | 退款号: REF-B',
          currency: 'USD',
          debitUsd: 40,
          creditUsd: 0,
          baseCurrencyDebit: 40,
          baseCurrencyCredit: 0,
          sourceCount: 1,
          sourceHint: '引用原暂挂凭证，不重复扣减渠道应收',
        },
        {
          id: 'refb-rc-2',
          summary: '转出原 REF-B 渠道退款暂挂余额',
          accountCode: '1221.08',
          accountName: '其他应收款—待核销渠道退款暂挂',
          auxiliary: '差异单: EXC-20260218-REFB | 引用: ' + voucher.voucherNo,
          currency: 'USD',
          debitUsd: 0,
          creditUsd: 40,
          baseCurrencyDebit: 0,
          baseCurrencyCredit: 40,
          sourceCount: 1,
          sourceHint: '暂挂余额清零，总资金影响仍为 $40',
        },
      ],
      timeline: [
        {
          date: asOfDate,
          stage: '已记账暂挂找到原单 AMZ-099，发起重分类',
          voucherNo: voucher.voucherNo,
          note: '仅调整暂挂与退款科目，不重复扣减渠道款项',
        },
      ],
    }

    setAdjustmentsByDate((prev) => ({
      ...prev,
      [asOfDate]: [newAdj, ...prev[asOfDate]],
    }))
    setActiveTab('adjustments')
    toast.success('已创建退款重分类申请 ADJ-202602-REFB', {
      duration: 2800,
      description: '仅重分类暂挂与销售退回科目，渠道应收累计仍仅冲减 $40。',
    })
  }

  const handleViewVoucher = (voucherId: string) => {
    setActiveTab('ledger')
    setSelectedVoucherId(voucherId)
  }

  const handleJumpToVoucherByNo = (voucherNo: string) => {
    const found = vouchers.find((v) => v.voucherNo === voucherNo)
    setActiveTab('ledger')
    if (found) {
      setSelectedVoucherId(found.id)
    } else {
      toast.info(`未在当前日期快照中找到 ${voucherNo}，可切换至 02-19 / 02-20 查看后续凭证`)
    }
  }

  const handleUpdateVoucher = (
    id: string,
    updater: (v: LedgerVoucher) => LedgerVoucher
  ) => {
    setVouchersByDate((prev) => ({
      ...prev,
      [asOfDate]: prev[asOfDate].map((v) => (v.id === id ? updater(v) : v)),
    }))
  }

  const handleInitiateAdjustment = (voucher: LedgerVoucher) => {
    const existing = adjustments.find(
      (a) => a.originalVoucherNo === voucher.voucherNo
    )
    if (existing) {
      setSelectedVoucherId(null)
      setActiveTab('adjustments')
      toast.info(`已为你定位到关联调整单 ${existing.adjustmentNo}`)
      return
    }

    const newAdj: AdjustmentCase = {
      id: `adj-new-${Date.now().toString().slice(-4)}`,
      adjustmentNo: `ADJ-202602-${String(adjustments.length + 10).padStart(3, '0')}`,
      category: voucher.periodStatus === '关闭' ? '跨期补记' : '重复冲销',
      originalVoucherNo: voucher.voucherNo,
      originalPeriod: voucher.period,
      originalPeriodStatus: voucher.periodStatus,
      targetPeriod: CURRENT_LEDGER_CONTEXT.period,
      channel: voucher.channel,
      reason: `由台账凭证 ${voucher.voucherNo} 发起更正申请（保留原凭证不覆盖）`,
      proposedAction:
        voucher.periodStatus === '关闭' ? '本期补记差额' : '反向冲销重做',
      originalAmountUsd: voucher.totalDebitUsd,
      revisedAmountUsd: 0,
      deltaAmountUsd: -voucher.totalDebitUsd,
      direction: '冲销费用',
      status: '待审批',
      owner: '财务主管 · 王琳',
      evidenceSummary: `关联原凭证 ${voucher.voucherNo}（${voucher.officialVoucherNo ?? voucher.erpVoucherId ?? '未记账'}）`,
      approvalRequirement: '需财务主管审批通过后生成更正草稿，再走台账复核与推送',
      linkedVoucherNos: [voucher.voucherNo],
      originalEntries: voucher.entries,
      proposedEntries: voucher.entries.map((line, idx) => ({
        ...line,
        id: `rev-${idx}-${line.id}`,
        summary: `冲销：${line.summary}`,
        debitUsd: line.creditUsd,
        creditUsd: line.debitUsd,
        baseCurrencyDebit: line.baseCurrencyCredit,
        baseCurrencyCredit: line.baseCurrencyDebit,
      })),
      timeline: [
        {
          date: asOfDate,
          stage: '由台账发起更正申请',
          voucherNo: voucher.voucherNo,
          note: '禁止直接改写原凭证，待审批后生成独立更正草稿',
        },
      ],
    }

    setAdjustmentsByDate((prev) => ({
      ...prev,
      [asOfDate]: [newAdj, ...prev[asOfDate]],
    }))
    setSelectedVoucherId(null)
    setActiveTab('adjustments')
    toast.success(`已发起调整单 ${newAdj.adjustmentNo}`, {
      description: '保留原凭证不覆盖，请在「调整与冲销」中查看分录对比并审批。',
    })
  }

  const handleApproveAndCreateDraft = (adj: AdjustmentCase) => {
    const newId = `vch-adj-${adj.id}-${Date.now().toString().slice(-4)}`
    const newVoucherNo = `VCH-202602-ADJ${String(vouchers.length + 1).padStart(2, '0')}`
    const totalDebit = adj.proposedEntries.reduce(
      (sum, line) => sum + line.debitUsd,
      0
    )
    const totalCredit = adj.proposedEntries.reduce(
      (sum, line) => sum + line.creditUsd,
      0
    )

    const newVoucher: LedgerVoucher = {
      id: newId,
      voucherNo: newVoucherNo,
      bizDate: asOfDate,
      postingDate: asOfDate,
      period: adj.targetPeriod,
      entity: CURRENT_LEDGER_CONTEXT.entity,
      ledgerBook: '美国电商主账套',
      channel: adj.channel,
      channelMode: '3P',
      voucherType:
        adj.category === '跨期补记' ? '跨期补记调整' : '重复入账冲销',
      summary: `${adj.proposedAction}（关联原凭证 ${adj.originalVoucherNo} · ${adj.adjustmentNo}）`,
      currency: 'USD',
      totalDebitUsd: totalDebit,
      totalCreditUsd: totalCredit,
      exchangeRate: 1.0,
      rateSource: 'USD 本位币（1:1）',
      ruleVersion: 'RULE-ADJ-v1.0',
      platformStatus: '草稿',
      deliveryStatus: '未推送',
      erpPostingStatus: '未确认',
      periodStatus: '开放',
      sourceBatchNo: adj.adjustmentNo,
      sourceDocRefs: [adj.adjustmentNo, adj.originalVoucherNo],
      relatedOriginalVoucherNo: adj.originalVoucherNo,
      relatedAdjustmentId: adj.id,
      entries: adj.proposedEntries,
      evidences: [
        {
          id: `ev-adj-${newId}`,
          type: '审核依据',
          name: `${adj.adjustmentNo} 财务审批记录与修订依据`,
          refNo: adj.adjustmentNo,
          status: '齐备',
        },
      ],
      flowLogs: [
        {
          id: `fl-adj-${newId}`,
          time: `${asOfDate} 15:12:00`,
          actor: '财务经理 · 审批通过',
          action: '生成更正凭证草稿',
          detail: `原期间 ${adj.originalPeriod}（${adj.originalPeriodStatus}），已保留原凭证 ${adj.originalVoucherNo} 不覆盖，在 ${adj.targetPeriod} 生成更正草稿 ${newVoucherNo}`,
        },
      ],
      sourceSamples: [
        {
          orderNo: adj.originalVoucherNo,
          platformTxNo: adj.adjustmentNo,
          sku: adj.proposedAction,
          amountUsd: Math.abs(adj.deltaAmountUsd),
          status: '已关联批次',
        },
      ],
    }

    setVouchersByDate((prev) => ({
      ...prev,
      [asOfDate]: [newVoucher, ...prev[asOfDate]],
    }))
    setAdjustmentsByDate((prev) => ({
      ...prev,
      [asOfDate]: prev[asOfDate].map((item) =>
        item.id === adj.id
          ? {
              ...item,
              status: '待核实',
              linkedVoucherNos: [...item.linkedVoucherNos, newVoucherNo],
              timeline: [
                ...item.timeline,
                {
                  date: asOfDate,
                  stage: '审批通过并生成更正草稿',
                  voucherNo: newVoucherNo,
                  note: '已进入凭证台账待复核与推送 ERP；确认生效后方可关闭调整单',
                },
              ],
            }
          : item
      ),
    }))

    toast.success(`已审批通过并生成更正草稿 ${newVoucherNo}`, {
      description: '请前往「凭证台账」复核并推送 ERP，确认生效后关闭调整单。',
    })
  }

  const handleJumpFromMonthEnd = (
    tab: VoucherCenterTab,
    filterHint?: string
  ) => {
    setMonthEndOpen(false)
    setActiveTab(tab)
    if (
      tab === 'ledger' &&
      (filterHint === 'delivery_issue' ||
        filterHint === 'pending_review' ||
        filterHint === 'all')
    ) {
      setLedgerFilterOverride(filterHint)
    } else {
      setLedgerFilterOverride(undefined)
    }
  }

  const handleJumpToRecon = (query: string) => {
    toast.info(`已跳转至「对账中心」，可检索 ${query} 查看三层全链路穿透`)
    void navigate({ to: '/reconciliation/reports' })
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5'>
        {/* Top-Level Page Header with Ledger Context, Date Controls & Month-End Entry */}
        <TooltipProvider delayDuration={150}>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-bold tracking-tight'>凭证中心</h1>
              <span className='inline-flex items-center gap-1.5 rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
                <Building2 className='h-3.5 w-3.5 shrink-0' />
                {CURRENT_LEDGER_CONTEXT.entity} · 美国电商主账套 (USD)
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='h-7 w-7 text-muted-foreground hover:text-foreground'
                    aria-label='口径与接口说明'
                  >
                    <HelpCircle className='h-4 w-4' />
                  </Button>
                </TooltipTrigger>
                <TooltipContent
                  side='bottom'
                  align='start'
                  className='max-w-xs space-y-1.5 p-3 text-xs leading-relaxed'
                >
                  <div className='font-medium text-foreground'>
                    账套与制证口径说明
                  </div>
                  <p className='text-muted-foreground'>
                    主体与账套：{CURRENT_LEDGER_CONTEXT.entity} ·{' '}
                    {CURRENT_LEDGER_CONTEXT.ledgerBook}（会计期间{' '}
                    {CURRENT_LEDGER_CONTEXT.period}）。
                  </p>
                  <p className='text-muted-foreground'>
                    平台审核与财务 ERP
                    异步记账严格分离，正式记账以财务核验字号为准；长短款独立分向追踪，严禁相互抵消。
                  </p>
                </TooltipContent>
              </Tooltip>
              <ReconDatePicker
                selectedDate={selectedDate}
                onSelectDate={(d) => {
                  if (d) setSelectedDate(d)
                }}
                allowClear={false}
                allLabel='2026-02-18'
                presets={DEMO_VOUCHER_DATES.map((item) => ({
                  label: item.label,
                  date: item.date,
                }))}
              />
            </div>

            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='gap-2'
                onClick={() => setMonthEndOpen(true)}
              >
                <CalendarCheck2 className='h-4 w-4 text-muted-foreground' />
                月结检查
                {monthEndIssueCategories > 0 && (
                  <StatusDot
                    tone='warning'
                    label={`${monthEndIssueCategories} 项待核`}
                  />
                )}
              </Button>
              <BusinessFlowMoreButton
                flowId='vouchers'
                currentNodeId={
                  monthEndOpen
                    ? 'vch-monthend'
                    : activeTab === 'workbench'
                      ? 'vch-draft'
                      : activeTab === 'ledger'
                        ? 'vch-review'
                        : 'vch-adjust'
                }
              />
            </div>
          </div>
        </TooltipProvider>

        {/* 3 Core Tabs: Workbench | Ledger | Adjustments */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as VoucherCenterTab)}
          className='flex flex-1 flex-col gap-4'
        >
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <TabsList>
              <TabsTrigger value='workbench' className='gap-1.5'>
                <Layers className='h-3.5 w-3.5' />
                制证工作台
                {pendingWorkbenchCount > 0 && (
                  <span className='ml-0.5 rounded bg-muted px-1.5 py-0.2 text-[11px] text-muted-foreground tabular-nums'>
                    {pendingWorkbenchCount}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value='ledger' className='gap-1.5'>
                <FileSpreadsheet className='h-3.5 w-3.5' />
                凭证台账
                <span className='ml-0.5 rounded bg-muted px-1.5 py-0.2 text-[11px] text-muted-foreground tabular-nums'>
                  {vouchers.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value='adjustments' className='gap-1.5'>
                <GitCompareArrows className='h-3.5 w-3.5' />
                调整与冲销
                {openAdjustmentsCount > 0 && (
                  <span className='ml-0.5 rounded bg-muted px-1.5 py-0.2 text-[11px] text-muted-foreground tabular-nums'>
                    {openAdjustmentsCount}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value='workbench' className='mt-0'>
            <VoucherWorkbench
              batches={batches}
              vouchers={vouchers}
              asOfDate={asOfDate}
              generatedBatchVoucherMap={generatedBatchVoucherMap}
              generatedItemVoucherMap={generatedItemVoucherMap}
              refundScenario={refundScenario}
              onRefundScenarioChange={setRefundScenario}
              refBOriginalFound={refBOriginalFound}
              onSetRefBOriginalFound={setRefBOriginalFound}
              ctrlBEvidenceCompleted={ctrlBEvidenceCompleted}
              onSetCtrlBEvidenceCompleted={setCtrlBEvidenceCompleted}
              onGenerateDraft={handleGenerateDraft}
              onGenerateRefundItems={handleGenerateRefundItems}
              onReviseRefBDraft={handleReviseRefBDraft}
              onCreateRefBReclassAdjustment={handleCreateRefBReclassAdjustment}
              onViewVoucher={handleViewVoucher}
              onJumpToRecon={handleJumpToRecon}
            />
          </TabsContent>

          <TabsContent value='ledger' className='mt-0'>
            <VoucherLedger
              vouchers={vouchers}
              selectedVoucherId={selectedVoucherId}
              onSelectVoucherId={setSelectedVoucherId}
              onUpdateVoucher={handleUpdateVoucher}
              onInitiateAdjustment={handleInitiateAdjustment}
              statusFilterOverride={ledgerFilterOverride}
              onClearFilterOverride={() => setLedgerFilterOverride(undefined)}
            />
          </TabsContent>

          <TabsContent value='adjustments' className='mt-0'>
            <VoucherAdjustments
              adjustments={adjustments}
              onApproveAndCreateDraft={handleApproveAndCreateDraft}
              onJumpToVoucher={handleJumpToVoucherByNo}
            />
          </TabsContent>
        </Tabs>
      </Main>

      <MonthEndSheet
        open={monthEndOpen}
        onOpenChange={setMonthEndOpen}
        asOfDate={asOfDate}
        batches={batches}
        vouchers={vouchers}
        adjustments={adjustments}
        generatedBatchVoucherMap={generatedBatchVoucherMap}
        generatedItemVoucherMap={generatedItemVoucherMap}
        refundScenario={refundScenario}
        ctrlBEvidenceCompleted={ctrlBEvidenceCompleted}
        onJumpToTab={handleJumpFromMonthEnd}
      />
    </>
  )
}
