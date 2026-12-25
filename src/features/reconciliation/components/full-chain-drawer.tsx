import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  Info,
  Landmark,
  ReceiptText,
  Scale,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  type BankTxnAllocation,
  type BusinessReconRecord,
  type FundingReconRecord,
  type ReconLayer,
  type SettlementReconRecord,
  type ThreeLayerSnapshot,
  formatCurrencyAmount,
} from '../three-layer-data'

export interface FullChainTarget {
  query: string
  initialLayer?: ReconLayer
}

interface FullChainDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: FullChainTarget | null
  snapshot: ThreeLayerSnapshot
  onAppealSettlement: (settlementId: string) => void
}

type EntityKind = 'order' | 'settlement' | 'payout' | 'bankTxn'

interface ResolvedCandidate {
  key: string
  kind: EntityKind
  primaryId: string
  title: string
  subtitle: string
  layer: ReconLayer
  statusLabel: string
  amountSummary: string
}

interface ChainContext {
  kind: EntityKind
  primaryId: string
  currency: 'USD' | 'EUR'
  focusBusiness: BusinessReconRecord | null
  focusFunding: FundingReconRecord | null
  focusBankTxn: BankTxnAllocation | null
  businessRecords: BusinessReconRecord[]
  settlement: SettlementReconRecord | null
  fundingRecords: FundingReconRecord[]
  batchPayoutTotal: number
  batchArrivedTotal: number
  batchUnarrivedTotal: number
  orderFeeSummary: {
    expected: number
    actual: number
    diff: number
  } | null
}

const ENTITY_KIND_LABEL: Record<EntityKind, string> = {
  order: '订单穿透',
  settlement: '结算批次穿透',
  payout: '打款单反查',
  bankTxn: '银行流水反查',
}

const ENTITY_SHORT_LABEL: Record<EntityKind, string> = {
  order: '订单',
  settlement: '结算单',
  payout: '打款单',
  bankTxn: '银行流水',
}

function sanitizeDemoText(text: string): string {
  return text
    .replace(/^主演示链路[：:]\s*/, '')
    .replace(/^样例\s*[A-F](?:\/[A-F])?[：:]\s*/, '')
}

function getStatusTone(status: string): StatusDotTone {
  switch (status) {
    case '已对平':
    case '跨日已平':
    case '足额到账':
      return 'success'
    case '结算差异':
    case '资金短款':
    case '金额不符':
    case '业务单边':
    case '渠道单边':
    case '孤立流水':
      return 'danger'
    case '申诉中':
    case '部分到账':
    case '部分到账 · 待核':
    case '缺计算依据':
      return 'warning'
    case '跨日挂账':
    case '在途':
    case '在途待核':
      return 'info'
    case '待出账':
    case '待打款':
    default:
      return 'neutral'
  }
}

const QUICK_LOOKUP_PRESETS = [
  { id: 'AMZ-001', label: 'AMZ-001 · 结算佣金多扣' },
  { id: 'AMZ-003', label: 'AMZ-003 · 未出账订单' },
  { id: 'SET-01', label: 'SET-01 · 结算批次' },
  { id: 'PAY-01', label: 'PAY-01 · 拆笔打款' },
  { id: 'BANK-HSBC-0217-01', label: 'BANK-HSBC-0217-01 · 流水反查' },
]

function formatDateRangeCompact(dates: string[]): string {
  const unique = Array.from(new Set(dates.filter(Boolean))).sort()
  if (unique.length === 0) return ''
  if (unique.length === 1) return unique[0]
  const first = unique[0]
  const last = unique[unique.length - 1]
  // Same YYYY-MM -> format as YYYY-MM-DD~DD (e.g. 2026-02-17~18)
  if (first.slice(0, 7) === last.slice(0, 7)) {
    return `${first}~${last.slice(8)}`
  }
  return `${first}~${last}`
}

function resolveCandidates(
  rawQuery: string,
  snapshot: ThreeLayerSnapshot
): ResolvedCandidate[] {
  const q = rawQuery.trim().toUpperCase()
  if (!q) return []

  const exactMatches: ResolvedCandidate[] = []
  const partialMatches: ResolvedCandidate[] = []
  const seenExact = new Set<string>()
  const seenPartial = new Set<string>()

  const pushUnique = (
    list: ResolvedCandidate[],
    seen: Set<string>,
    item: ResolvedCandidate
  ) => {
    if (seen.has(item.key)) return
    seen.add(item.key)
    list.push(item)
  }

  for (const b of snapshot.businessRecords) {
    const candidate: ResolvedCandidate = {
      key: `order:${b.id}`,
      kind: 'order',
      primaryId: b.orderNo,
      title: `${b.orderNo}${b.platformTxNo ? ` (${b.platformTxNo})` : ''}`,
      subtitle: `${b.tradeDate} · ${b.channel} · ${b.eventType} · ${b.sku}`,
      layer: 'business',
      statusLabel: b.status,
      amountSummary: `中台 ${formatCurrencyAmount(b.bizAmount, b.currency)}`,
    }

    const orderUpper = b.orderNo.toUpperCase()
    const txUpper = b.platformTxNo?.toUpperCase() ?? ''
    const idUpper = b.id.toUpperCase()
    if (orderUpper === q || txUpper === q || idUpper === q) {
      pushUnique(exactMatches, seenExact, candidate)
    } else if (
      orderUpper.includes(q) ||
      txUpper.includes(q) ||
      idUpper.includes(q) ||
      b.sku.toUpperCase().includes(q)
    ) {
      pushUnique(partialMatches, seenPartial, candidate)
    }
  }

  for (const s of snapshot.settlementRecords) {
    const candidate: ResolvedCandidate = {
      key: `settlement:${s.settlementId}`,
      kind: 'settlement',
      primaryId: s.settlementId,
      title: s.settlementId,
      subtitle: `${s.billDate} · ${s.channel} · 账期 ${s.periodRange}`,
      layer: 'settlement',
      statusLabel: s.status,
      amountSummary: `应结 ${formatCurrencyAmount(s.expectedAmount, s.currency)} / 实结 ${formatCurrencyAmount(s.actualAmount, s.currency)}`,
    }

    const sidUpper = s.settlementId.toUpperCase()
    const idUpper = s.id.toUpperCase()
    if (sidUpper === q || idUpper === q) {
      pushUnique(exactMatches, seenExact, candidate)
    } else if (
      sidUpper.includes(q) ||
      idUpper.includes(q) ||
      s.sourceBillFile.toUpperCase().includes(q)
    ) {
      pushUnique(partialMatches, seenPartial, candidate)
    }
  }

  for (const f of snapshot.fundingRecords) {
    if (f.payoutId) {
      const candidate: ResolvedCandidate = {
        key: `payout:${f.payoutId}`,
        kind: 'payout',
        primaryId: f.payoutId,
        title: f.payoutId,
        subtitle: `打款日 ${f.payoutDate} · ${f.bankAccount} · 批次 ${f.relatedSettlementId ?? '无'}`,
        layer: 'funding',
        statusLabel: f.reconStatus,
        amountSummary: `打款 ${formatCurrencyAmount(f.payoutAmount, f.currency)} / 到账 ${formatCurrencyAmount(f.arrivedAmount, f.currency)}`,
      }
      const pidUpper = f.payoutId.toUpperCase()
      const idUpper = f.id.toUpperCase()
      if (pidUpper === q || idUpper === q) {
        pushUnique(exactMatches, seenExact, candidate)
      } else if (pidUpper.includes(q) || idUpper.includes(q)) {
        pushUnique(partialMatches, seenPartial, candidate)
      }
    }

    for (const alloc of f.bankAllocations) {
      const candidate: ResolvedCandidate = {
        key: `bankTxn:${alloc.bankTxnId}`,
        kind: 'bankTxn',
        primaryId: alloc.bankTxnId,
        title: alloc.bankTxnId,
        subtitle: `到账日 ${alloc.arrivedDate} · ${alloc.bankAccount} · 关联 ${f.payoutId ?? f.id}`,
        layer: 'funding',
        statusLabel: f.reconStatus,
        amountSummary: `入账 ${formatCurrencyAmount(alloc.allocatedAmount, alloc.currency)}`,
      }
      const bidUpper = alloc.bankTxnId.toUpperCase()
      if (bidUpper === q) {
        pushUnique(exactMatches, seenExact, candidate)
      } else if (bidUpper.includes(q)) {
        pushUnique(partialMatches, seenPartial, candidate)
      }
    }
  }

  return exactMatches.length > 0 ? exactMatches : partialMatches
}

function buildChainContext(
  candidate: ResolvedCandidate,
  snapshot: ThreeLayerSnapshot
): ChainContext | null {
  let focusBusiness: BusinessReconRecord | null = null
  let focusFunding: FundingReconRecord | null = null
  let focusBankTxn: BankTxnAllocation | null = null
  let settlement: SettlementReconRecord | null = null
  let businessRecords: BusinessReconRecord[] = []
  let fundingRecords: FundingReconRecord[] = []

  if (candidate.kind === 'order') {
    focusBusiness =
      snapshot.businessRecords.find(
        (b) => `order:${b.id}` === candidate.key || b.orderNo === candidate.primaryId
      ) ?? null
    if (!focusBusiness) return null

    businessRecords = snapshot.businessRecords.filter(
      (b) => b.orderNo === focusBusiness!.orderNo
    )

    if (focusBusiness.relatedSettlementId) {
      settlement =
        snapshot.settlementRecords.find(
          (s) => s.settlementId === focusBusiness!.relatedSettlementId
        ) ?? null
    } else {
      settlement =
        snapshot.settlementRecords.find((s) =>
          s.orderNos.includes(focusBusiness!.orderNo)
        ) ?? null
    }

    if (settlement) {
      fundingRecords = snapshot.fundingRecords.filter(
        (f) => f.relatedSettlementId === settlement!.settlementId
      )
    }
  } else if (candidate.kind === 'settlement') {
    settlement =
      snapshot.settlementRecords.find(
        (s) => s.settlementId === candidate.primaryId
      ) ?? null
    if (!settlement) return null

    businessRecords = snapshot.businessRecords.filter((b) =>
      settlement!.orderNos.includes(b.orderNo)
    )
    fundingRecords = snapshot.fundingRecords.filter(
      (f) => f.relatedSettlementId === settlement!.settlementId
    )
  } else if (candidate.kind === 'payout') {
    focusFunding =
      snapshot.fundingRecords.find((f) => f.payoutId === candidate.primaryId) ??
      null
    if (!focusFunding) return null

    if (focusFunding.relatedSettlementId) {
      settlement =
        snapshot.settlementRecords.find(
          (s) => s.settlementId === focusFunding!.relatedSettlementId
        ) ?? null
      // Reverse lookup shows all payouts in the same batch (strictly deduplicated)
      fundingRecords = snapshot.fundingRecords.filter(
        (f) => f.relatedSettlementId === focusFunding!.relatedSettlementId
      )
    } else {
      fundingRecords = [focusFunding]
    }

    const targetOrders = new Set(
      settlement?.orderNos ?? focusFunding.relatedOrderNos
    )
    businessRecords = snapshot.businessRecords.filter((b) =>
      targetOrders.has(b.orderNo)
    )
  } else if (candidate.kind === 'bankTxn') {
    for (const f of snapshot.fundingRecords) {
      const alloc = f.bankAllocations.find(
        (a) => a.bankTxnId === candidate.primaryId
      )
      if (alloc) {
        focusFunding = f
        focusBankTxn = alloc
        break
      }
    }
    if (!focusFunding || !focusBankTxn) return null

    if (focusFunding.relatedSettlementId) {
      settlement =
        snapshot.settlementRecords.find(
          (s) => s.settlementId === focusFunding!.relatedSettlementId
        ) ?? null
      fundingRecords = snapshot.fundingRecords.filter(
        (f) => f.relatedSettlementId === focusFunding!.relatedSettlementId
      )
    } else {
      fundingRecords = [focusFunding]
    }

    const targetOrders = new Set(
      settlement?.orderNos ?? focusFunding.relatedOrderNos
    )
    businessRecords = snapshot.businessRecords.filter((b) =>
      targetOrders.has(b.orderNo)
    )
  }

  // Strictly deduplicate funding records by id so batch totals are never doubled
  const uniqueFundingMap = new Map<string, FundingReconRecord>()
  for (const f of fundingRecords) {
    uniqueFundingMap.set(f.id, f)
  }
  const dedupedFunding = Array.from(uniqueFundingMap.values())

  const batchPayoutTotal = dedupedFunding.reduce(
    (sum, f) => sum + (f.payoutAmount ?? 0),
    0
  )
  const batchArrivedTotal = dedupedFunding.reduce(
    (sum, f) => sum + f.arrivedAmount,
    0
  )
  const batchUnarrivedTotal = dedupedFunding.reduce(
    (sum, f) => sum + (f.unarrivedAmount ?? 0),
    0
  )

  let orderFeeSummary: ChainContext['orderFeeSummary'] = null
  if (candidate.kind === 'order' && focusBusiness && settlement) {
    const lines = settlement.feeLines.filter(
      (line) => line.orderNo === focusBusiness!.orderNo
    )
    if (lines.length > 0) {
      orderFeeSummary = {
        expected: lines.reduce((sum, l) => sum + l.expectedAmount, 0),
        actual: lines.reduce((sum, l) => sum + l.actualAmount, 0),
        diff: lines.reduce((sum, l) => sum + l.diffAmount, 0),
      }
    }
  }

  const currency =
    focusBusiness?.currency ??
    settlement?.currency ??
    focusFunding?.currency ??
    'USD'

  return {
    kind: candidate.kind,
    primaryId: candidate.primaryId,
    currency,
    focusBusiness,
    focusFunding,
    focusBankTxn,
    businessRecords,
    settlement,
    fundingRecords: dedupedFunding,
    batchPayoutTotal,
    batchArrivedTotal,
    batchUnarrivedTotal,
    orderFeeSummary,
  }
}

export function FullChainDrawer({
  open,
  onOpenChange,
  target,
  snapshot,
  onAppealSettlement,
}: FullChainDrawerProps) {
  const seedKey =
    open && target ? `${target.query}::${target.initialLayer ?? ''}` : ''

  const [navState, setNavState] = useState<{
    seedKey: string
    stack: FullChainTarget[]
    searchInput: string
    layerOverride: ReconLayer | null
    drawerTab: 'overview' | 'details'
  }>({
    seedKey: '',
    stack: [],
    searchInput: '',
    layerOverride: null,
    drawerTab: 'overview',
  })

  const isSynced = navState.seedKey === seedKey
  const historyStack = isSynced ? navState.stack : target ? [target] : []
  const searchInput = isSynced ? navState.searchInput : (target?.query ?? '')
  const layerOverride = isSynced ? navState.layerOverride : null
  const drawerTab = isSynced ? navState.drawerTab : 'overview'

  const currentTarget =
    historyStack.length > 0 ? historyStack[historyStack.length - 1] : target
  const currentQuery = currentTarget?.query ?? ''

  const candidates = useMemo(() => {
    if (!currentQuery) return []
    return resolveCandidates(currentQuery, snapshot)
  }, [currentQuery, snapshot])

  const resolvedCandidate = candidates.length === 1 ? candidates[0] : null

  const chain = useMemo(() => {
    if (!resolvedCandidate) return null
    return buildChainContext(resolvedCandidate, snapshot)
  }, [resolvedCandidate, snapshot])

  const activeLayer: ReconLayer =
    layerOverride ??
    currentTarget?.initialLayer ??
    resolvedCandidate?.layer ??
    'business'

  const setSearchInput = (value: string) => {
    setNavState({
      seedKey,
      stack: historyStack,
      searchInput: value,
      layerOverride,
      drawerTab,
    })
  }

  const setActiveLayer = (layer: ReconLayer, switchToDetails = false) => {
    setNavState({
      seedKey,
      stack: historyStack,
      searchInput,
      layerOverride: layer,
      drawerTab: switchToDetails ? 'details' : drawerTab,
    })
  }

  const setDrawerTab = (nextTab: 'overview' | 'details') => {
    setNavState({
      seedKey,
      stack: historyStack,
      searchInput,
      layerOverride,
      drawerTab: nextTab,
    })
  }

  const navigateTo = (nextQuery: string, nextLayer?: ReconLayer) => {
    const trimmed = nextQuery.trim()
    if (!trimmed) return
    const top = historyStack[historyStack.length - 1]
    if (
      top &&
      top.query.trim().toUpperCase() === trimmed.toUpperCase() &&
      (!nextLayer || top.initialLayer === nextLayer)
    ) {
      if (nextLayer) setActiveLayer(nextLayer)
      return
    }
    setNavState({
      seedKey,
      stack: [...historyStack, { query: trimmed, initialLayer: nextLayer }],
      searchInput: trimmed,
      layerOverride: nextLayer ?? null,
      drawerTab: 'overview',
    })
  }

  const handleGoBack = () => {
    if (historyStack.length <= 1) return
    const nextStack = historyStack.slice(0, -1)
    const prevTarget = nextStack[nextStack.length - 1]
    setNavState({
      seedKey,
      stack: nextStack,
      searchInput: prevTarget.query,
      layerOverride: prevTarget.initialLayer ?? null,
      drawerTab: 'overview',
    })
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchInput.trim()) return
    navigateTo(searchInput.trim())
  }

  // Compute independent 3-layer card summaries
  const layerCards = useMemo(() => {
    if (!chain) return null
    const cur = chain.currency

    // Card 1: Business Layer
    let bizStatus = '待核对'
    let bizMeta = '暂无关联交易记录'
    let bizSummary = '未匹配到中台交易'
    if (chain.kind === 'order' && chain.focusBusiness) {
      const b = chain.focusBusiness
      bizStatus = b.status
      bizMeta = `${b.tradeDate} · ${b.orderNo}`
      bizSummary = `中台 ${formatCurrencyAmount(b.bizAmount, cur)} / 平台 ${formatCurrencyAmount(b.platformAmount, cur)}`
    } else if (chain.businessRecords.length > 0) {
      const firstUnmatched = chain.businessRecords.find(
        (b) => b.status !== '已对平' && b.status !== '跨日已平'
      )
      bizStatus = firstUnmatched
        ? firstUnmatched.status
        : chain.businessRecords.some((b) => b.status === '跨日已平')
          ? '跨日已平'
          : '已对平'
      const orderIds = chain.businessRecords.map((b) => b.orderNo).join(' / ')
      const sumBiz = chain.businessRecords.reduce((s, b) => s + b.bizAmount, 0)
      const allHavePlatform = chain.businessRecords.every(
        (b) => b.platformAmount !== null
      )
      const sumPlat = allHavePlatform
        ? chain.businessRecords.reduce((s, b) => s + (b.platformAmount ?? 0), 0)
        : null
      bizMeta = `${chain.businessRecords.length} 笔关联订单 · ${orderIds}`
      bizSummary = `中台 ${formatCurrencyAmount(sumBiz, cur)} / 平台 ${formatCurrencyAmount(sumPlat, cur)}`
    }

    // Card 2: Settlement Layer (never fabricate settlement!)
    let settleStatus = '待出账'
    let settleMeta = '暂未进入平台结算批次'
    let settleSummary = '未出账单，不产生结算差异'
    let settleDiffLabel: string | null = null
    if (chain.settlement) {
      const s = chain.settlement
      settleStatus = s.status
      settleMeta = `${s.billDate} · ${s.settlementId}`
      if (chain.kind === 'order' && chain.orderFeeSummary) {
        const { expected, actual, diff } = chain.orderFeeSummary
        settleSummary = `应结 ${formatCurrencyAmount(expected, cur)} / 实结 ${formatCurrencyAmount(actual, cur)}`
        if (diff !== 0) {
          settleDiffLabel = `${diff < 0 ? '多扣 ' : '多结 '}${formatCurrencyAmount(diff, cur, true)}`
        }
      } else {
        settleSummary = `应结 ${formatCurrencyAmount(s.expectedAmount, cur)} / 实结 ${formatCurrencyAmount(s.actualAmount, cur)}`
        if (s.diffAmount !== 0) {
          settleDiffLabel = `差异 ${formatCurrencyAmount(s.diffAmount, cur, true)}`
        }
      }
    }

    // Card 3: Funding Layer (never fabricate $0 payout!)
    let fundStatus = '待打款'
    let fundMeta = '暂未生成打款指令'
    let fundSummary = '未进入打款阶段，不产生资金差异'
    let fundDiffLabel: string | null = null
    if (chain.fundingRecords.length > 0) {
      const hasShortfall = chain.fundingRecords.some(
        (f) => f.reconStatus === '资金短款'
      )
      if (hasShortfall) {
        fundStatus = '资金短款'
      } else if (
        chain.batchPayoutTotal > 0 &&
        chain.batchArrivedTotal >= chain.batchPayoutTotal
      ) {
        fundStatus = '足额到账'
      } else if (chain.batchArrivedTotal > 0) {
        fundStatus = '部分到账'
      } else {
        fundStatus = '在途'
      }

      const arrivedDates = chain.fundingRecords.flatMap((f) =>
        f.bankAllocations.map((a) => a.arrivedDate)
      )
      const expectedDates = chain.fundingRecords.map(
        (f) => f.expectedArrivalDate
      )
      const dateStr =
        arrivedDates.length > 0
          ? formatDateRangeCompact(arrivedDates)
          : `预计 ${formatDateRangeCompact(expectedDates)}`
      const payoutIdsStr = chain.fundingRecords
        .map((f) => f.payoutId ?? f.id)
        .join(' / ')
      fundMeta = `${dateStr} · ${payoutIdsStr}`

      const prefix = chain.kind === 'order' ? '批次打款' : '打款'
      fundSummary = `${prefix} ${formatCurrencyAmount(chain.batchPayoutTotal, cur)} / 到账 ${formatCurrencyAmount(chain.batchArrivedTotal, cur)}`
      if (chain.batchUnarrivedTotal > 0) {
        fundDiffLabel = `未到 ${formatCurrencyAmount(chain.batchUnarrivedTotal, cur)}`
      }
    }

    return {
      business: {
        layer: 'business' as ReconLayer,
        step: '① 业务对账',
        status: bizStatus,
        meta: bizMeta,
        summary: bizSummary,
        diffLabel: null as string | null,
      },
      settlement: {
        layer: 'settlement' as ReconLayer,
        step: '② 结算对账',
        status: settleStatus,
        meta: settleMeta,
        summary: settleSummary,
        diffLabel: settleDiffLabel,
      },
      funding: {
        layer: 'funding' as ReconLayer,
        step: '③ 资金对账',
        status: fundStatus,
        meta: fundMeta,
        summary: fundSummary,
        diffLabel: fundDiffLabel,
      },
    }
  }, [chain])

  const handleDownloadSourceBill = () => {
    if (!chain) {
      toast.info('当前无可下载的原始账单文件')
      return
    }
    const files = new Set<string>()
    if (activeLayer === 'business') {
      chain.businessRecords.forEach((b) => files.add(b.sourceBillFile))
    } else if (activeLayer === 'settlement' && chain.settlement) {
      files.add(chain.settlement.sourceBillFile)
    } else if (activeLayer === 'funding') {
      chain.fundingRecords.forEach((f) => {
        files.add(f.sourceBillFile)
        f.bankAllocations.forEach((a) => files.add(a.bankStatementFile))
      })
    }
    const fileList =
      files.size > 0
        ? Array.from(files).join('、')
        : '当前层级暂无已归档原始账单'
    toast.info(`原始账单下载入口已触发（演示模式）`, {
      description: `关联原件：${fileList}`,
    })
  }

  const handleExportReconResult = () => {
    const label = chain?.primaryId ?? currentTarget?.query ?? '当前视图'
    toast.success(`已提交对账结果导出任务（演示模式）`, {
      description: `导出范围：${label} 三层穿透快照（截至 ${snapshot.asOfDate}）`,
    })
  }

  const handleAppealClick = (settlementId: string, diffAmount: number, currency: 'USD' | 'EUR') => {
    onAppealSettlement(settlementId)
    toast.success(`已对 ${settlementId} 发起平台申诉`, {
      description: `状态更新为「申诉中」，严格保留差异金额 ${formatCurrencyAmount(diffAmount, currency, true)}（未改为已对平）。`,
    })
  }

  const previousEntry =
    historyStack.length > 1 ? historyStack[historyStack.length - 2] : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' size='l2'>
        <SheetHeader className='gap-3 border-b px-6 py-4 pe-12'>
          {/* Row 1: Title + Primary ID + Back button (well clear of top-right close X) */}
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex flex-wrap items-center gap-2'>
              {historyStack.length > 1 && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-7 gap-1 px-2 text-xs'
                  onClick={handleGoBack}
                >
                  <ArrowLeft className='h-3.5 w-3.5' />
                  返回
                  {previousEntry ? (
                    <span className='hidden font-mono text-[11px] text-muted-foreground sm:inline'>
                      ({previousEntry.query})
                    </span>
                  ) : null}
                </Button>
              )}
              <SheetTitle className='flex flex-wrap items-center gap-2 text-base'>
                <span>全链路三层穿透</span>
                {currentTarget?.query && (
                  <span className='rounded bg-muted px-2 py-0.5 font-mono text-sm font-semibold'>
                    {chain?.primaryId ?? currentTarget.query}
                  </span>
                )}
              </SheetTitle>
              <span className='text-xs text-muted-foreground'>
                {chain
                  ? ENTITY_KIND_LABEL[chain.kind]
                  : candidates.length > 1
                    ? '多笔匹配'
                    : '单据追踪'}
                {' · '}截至 {snapshot.asOfDate}
              </span>
            </div>
          </div>

          <SheetDescription className='text-xs'>
            业务、结算、资金三层保持独立核对结论，点击任意单号可正反向追溯，跨层金额分列不相加。
          </SheetDescription>

          {/* Row 2: Search Form + Quick Preset Select + Compact Actions */}
          <div className='flex flex-wrap items-center justify-between gap-2 pt-0.5'>
            <div className='flex flex-wrap items-center gap-2'>
              <form
                onSubmit={handleSearchSubmit}
                className='flex items-center gap-1.5'
              >
                <div className='relative w-56 sm:w-64'>
                  <Search className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder='输入订单/结算/打款/流水号...'
                    className='h-8 pl-8 font-mono text-xs'
                  />
                </div>
                <Button
                  type='submit'
                  size='sm'
                  variant='secondary'
                  className='h-8 px-2.5 text-xs'
                >
                  穿透
                </Button>
              </form>

              <Select
                value=''
                onValueChange={(val) => {
                  if (val) navigateTo(val)
                }}
              >
                <SelectTrigger size='sm' className='h-8 w-[160px] text-xs'>
                  <SelectValue placeholder='快捷切换单号' />
                </SelectTrigger>
                <SelectContent>
                  {QUICK_LOOKUP_PRESETS.map((p) => (
                    <SelectItem key={p.id} value={p.id} className='text-xs'>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='flex items-center gap-1.5'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='h-8 gap-1.5 px-2.5 text-xs'
                onClick={handleDownloadSourceBill}
              >
                <Download className='h-3.5 w-3.5' />
                原件
              </Button>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='h-8 gap-1.5 px-2.5 text-xs'
                onClick={handleExportReconResult}
              >
                <FileDown className='h-3.5 w-3.5' />
                导出
              </Button>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='h-8 gap-1.5 px-2.5 text-xs'
                asChild
              >
                <Link
                  to='/reconciliation/exceptions'
                  onClick={() => onOpenChange(false)}
                >
                  差异处理
                  <ExternalLink className='h-3 w-3' />
                </Link>
              </Button>
            </div>
          </div>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          {/* Case 1: Multiple matches disambiguation */}
          {candidates.length > 1 && (
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <div className='text-sm font-medium'>
                  关键词「
                  <span className='font-mono'>{currentTarget?.query}</span>
                  」匹配到 {candidates.length} 条记录，请选择要穿透的单据：
                </div>
              </div>
              <div className='grid grid-cols-1 gap-2'>
                {candidates.map((c) => (
                  <button
                    key={c.key}
                    type='button'
                    onClick={() => navigateTo(c.primaryId, c.layer)}
                    className='flex items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-left transition-colors hover:border-primary/50 hover:bg-muted/40'
                  >
                    <div className='min-w-0 space-y-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='text-xs text-muted-foreground'>
                          {ENTITY_SHORT_LABEL[c.kind]}
                        </span>
                        <span className='font-mono text-sm font-semibold'>
                          {c.title}
                        </span>
                        <StatusDot
                          tone={getStatusTone(c.statusLabel)}
                          label={c.statusLabel}
                        />
                      </div>
                      <div className='truncate text-xs text-muted-foreground'>
                        {c.subtitle}
                      </div>
                    </div>
                    <div className='flex shrink-0 items-center gap-3'>
                      <span className='hidden font-mono text-xs font-medium tabular-nums sm:inline'>
                        {c.amountSummary}
                      </span>
                      <ArrowRight className='h-4 w-4 text-muted-foreground' />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Case 2: No match found */}
          {candidates.length === 0 && (
            <div className='rounded-lg border border-dashed bg-muted/20 p-6 text-center'>
              <Search className='mx-auto mb-2 h-8 w-8 text-muted-foreground/60' />
              <p className='text-sm font-medium'>
                未在当前账期快照（截至 {snapshot.asOfDate}）中找到单号「
                <span className='font-mono'>{currentTarget?.query ?? ''}</span>」
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                支持按订单号、平台交易流水号、结算单号、打款单号或银行入账流水号进行正反向穿透。
              </p>
              <div className='mt-4 flex flex-wrap justify-center gap-2'>
                {QUICK_LOOKUP_PRESETS.map((sample) => (
                  <Button
                    key={sample.id}
                    type='button'
                    variant='outline'
                    size='sm'
                    className='h-7 font-mono text-xs'
                    onClick={() => navigateTo(sample.id)}
                  >
                    {sample.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Case 3: Single resolved chain -> L3 2 Tabs */}
          {chain && layerCards && (
            <Tabs
              value={drawerTab}
              onValueChange={(v) => setDrawerTab(v as 'overview' | 'details')}
              className='space-y-4'
            >
              <TabsList className='h-9'>
                <TabsTrigger value='overview' className='px-4 text-xs'>
                  三层链路概览
                </TabsTrigger>
                <TabsTrigger value='details' className='gap-1.5 px-4 text-xs'>
                  关联单据明细与申诉
                  {chain.settlement?.status === '结算差异' && (
                    <span className='h-1.5 w-1.5 rounded-full bg-red-500' />
                  )}
                </TabsTrigger>
              </TabsList>

              {/* L3 Tab 1: 三层链路概览 */}
              <TabsContent value='overview' className='space-y-5'>
                {/* Top 3 Independent Layer Cards (Anti-wrap layout) */}
                <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
                  {(
                    [
                      layerCards.business,
                      layerCards.settlement,
                      layerCards.funding,
                    ] as const
                  ).map((card) => {
                    const isActive = activeLayer === card.layer
                    return (
                      <button
                        key={card.layer}
                        type='button'
                        onClick={() => setActiveLayer(card.layer, true)}
                        className={cn(
                          'flex flex-col justify-between gap-2.5 rounded-lg border p-3.5 text-left transition-all',
                          isActive
                            ? 'border-primary bg-primary/[0.03] ring-1 ring-primary/25'
                            : 'border-border bg-card hover:border-muted-foreground/40 hover:bg-muted/30'
                        )}
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <span className='text-xs font-semibold tracking-tight text-foreground'>
                            {card.step}
                          </span>
                          <StatusDot
                            tone={getStatusTone(card.status)}
                            label={card.status}
                          />
                        </div>
                        <div className='truncate font-mono text-xs text-muted-foreground'>
                          {card.meta}
                        </div>
                        <div className='space-y-1'>
                          <div className='truncate text-xs font-medium text-foreground tabular-nums'>
                            {card.summary}
                          </div>
                          {card.diffLabel && (
                            <div
                              className={cn(
                                'whitespace-nowrap font-mono text-xs font-semibold tabular-nums',
                                card.layer === 'settlement'
                                  ? 'text-destructive'
                                  : 'text-amber-600 dark:text-amber-400'
                              )}
                            >
                              {card.diffLabel}
                            </div>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Settlement Appeal Quick Banner on Overview */}
                {chain.settlement?.status === '结算差异' && (
                  <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-xs'>
                    <div className='space-y-0.5'>
                      <div className='font-semibold text-destructive'>
                        结算层存在费率多扣差异（
                        {formatCurrencyAmount(
                          chain.settlement.diffAmount,
                          chain.settlement.currency,
                          true
                        )}
                        ）
                      </div>
                      <p className='text-muted-foreground'>
                        {sanitizeDemoText(chain.settlement.note)}
                      </p>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        className='h-7 px-2.5 text-xs'
                        onClick={() => setActiveLayer('settlement', true)}
                      >
                        查看费用明细
                      </Button>
                      <Button
                        type='button'
                        size='sm'
                        variant='destructive'
                        className='h-7 gap-1.5 px-3 text-xs'
                        onClick={() =>
                          handleAppealClick(
                            chain.settlement!.settlementId,
                            chain.settlement!.diffAmount,
                            chain.settlement!.currency
                          )
                        }
                      >
                        <ShieldAlert className='h-3.5 w-3.5' />
                        发起申诉
                      </Button>
                    </div>
                  </div>
                )}

                {chain.settlement?.status === '申诉中' && (
                  <div className='flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'>
                    <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
                    <div>
                      <span className='font-semibold'>平台申诉已提交（申诉中）</span>
                      ：本批次{' '}
                      <span className='font-mono font-semibold'>
                        {chain.settlement.settlementId}
                      </span>{' '}
                      针对{' '}
                      <span className='font-mono font-semibold'>
                        {chain.settlement.disputedOrderNo ?? '异常费项'}
                      </span>{' '}
                      的差异金额{' '}
                      <span className='font-mono font-semibold tabular-nums'>
                        {formatCurrencyAmount(
                          chain.settlement.diffAmount,
                          chain.settlement.currency,
                          true
                        )}
                      </span>{' '}
                      保持挂账保留，等待平台赔付结案。
                    </div>
                  </div>
                )}

                {/* Linked Entities & Audit Summary */}
                <div className='space-y-3 rounded-lg border bg-card p-4'>
                  <div className='flex items-center justify-between'>
                    <h4 className='text-xs font-semibold text-foreground'>
                      单据关联关系与核对摘要
                    </h4>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-7 gap-1 px-2 text-xs text-primary'
                      onClick={() => setDrawerTab('details')}
                    >
                      进入明细与申诉
                      <ArrowRight className='h-3.5 w-3.5' />
                    </Button>
                  </div>

                  <div className='grid grid-cols-1 gap-3 text-xs sm:grid-cols-3'>
                    <div className='space-y-1.5 rounded-md bg-muted/30 p-3'>
                      <div className='text-muted-foreground'>关联业务订单</div>
                      <div className='flex flex-wrap gap-1.5'>
                        {chain.businessRecords.length > 0 ? (
                          chain.businessRecords.map((b) => (
                            <button
                              key={b.id}
                              type='button'
                              onClick={() => navigateTo(b.orderNo, 'business')}
                              className='inline-flex items-center gap-0.5 rounded border bg-background px-1.5 py-0.5 font-mono text-xs font-medium hover:border-primary hover:text-primary'
                            >
                              {b.orderNo}
                              <ArrowUpRight className='h-3 w-3 opacity-70' />
                            </button>
                          ))
                        ) : (
                          <span className='text-muted-foreground'>无</span>
                        )}
                      </div>
                    </div>

                    <div className='space-y-1.5 rounded-md bg-muted/30 p-3'>
                      <div className='text-muted-foreground'>所属结算批次</div>
                      <div>
                        {chain.settlement ? (
                          <button
                            type='button'
                            onClick={() =>
                              navigateTo(
                                chain.settlement!.settlementId,
                                'settlement'
                              )
                            }
                            className='inline-flex items-center gap-0.5 rounded border bg-background px-1.5 py-0.5 font-mono text-xs font-medium hover:border-primary hover:text-primary'
                          >
                            {chain.settlement.settlementId}
                            <ArrowUpRight className='h-3 w-3 opacity-70' />
                          </button>
                        ) : (
                          <span className='text-muted-foreground'>待出账</span>
                        )}
                      </div>
                    </div>

                    <div className='space-y-1.5 rounded-md bg-muted/30 p-3'>
                      <div className='text-muted-foreground'>关联打款指令</div>
                      <div className='flex flex-wrap gap-1.5'>
                        {chain.fundingRecords.length > 0 ? (
                          chain.fundingRecords.map((f) => (
                            <button
                              key={f.id}
                              type='button'
                              onClick={() =>
                                navigateTo(f.payoutId ?? f.id, 'funding')
                              }
                              className='inline-flex items-center gap-0.5 rounded border bg-background px-1.5 py-0.5 font-mono text-xs font-medium hover:border-primary hover:text-primary'
                            >
                              {f.payoutId ?? f.id}
                              <ArrowUpRight className='h-3 w-3 opacity-70' />
                            </button>
                          ))
                        ) : (
                          <span className='text-muted-foreground'>待打款</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clean Sanitized Notes per Layer */}
                  <div className='space-y-1.5 border-t pt-3 text-xs text-muted-foreground'>
                    {chain.businessRecords[0] && (
                      <p>
                        <span className='font-medium text-foreground'>业务层：</span>
                        {sanitizeDemoText(chain.businessRecords[0].note)}
                      </p>
                    )}
                    {chain.settlement && (
                      <p>
                        <span className='font-medium text-foreground'>结算层：</span>
                        {sanitizeDemoText(chain.settlement.note)}
                      </p>
                    )}
                    {chain.fundingRecords[0] && (
                      <p>
                        <span className='font-medium text-foreground'>资金层：</span>
                        {sanitizeDemoText(chain.fundingRecords[0].note)}
                      </p>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* L3 Tab 2: 关联单据明细与申诉 */}
              <TabsContent value='details' className='space-y-4'>
                {/* Compact Layer Switcher */}
                <div className='flex flex-wrap items-center gap-1.5 rounded-lg border bg-muted/30 p-1'>
                  {(
                    [
                      layerCards.business,
                      layerCards.settlement,
                      layerCards.funding,
                    ] as const
                  ).map((card) => {
                    const isActive = activeLayer === card.layer
                    return (
                      <button
                        key={card.layer}
                        type='button'
                        onClick={() => setActiveLayer(card.layer)}
                        className={cn(
                          'flex flex-1 items-center justify-between gap-2 rounded-md px-3 py-1.5 text-xs transition-colors',
                          isActive
                            ? 'bg-background font-semibold text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <span className='whitespace-nowrap'>{card.step}</span>
                        <StatusDot
                          tone={getStatusTone(card.status)}
                          label={card.status}
                        />
                      </button>
                    )
                  })}
                </div>

              {/* Active Layer Detail Panel */}
              {activeLayer === 'business' && (
                <section className='space-y-4'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <ReceiptText className='h-4 w-4 text-primary' />
                      <h3 className='text-sm font-semibold'>
                        ① 业务对账明细（交易层 · 逐笔事件）
                      </h3>
                    </div>
                    {chain.businessRecords[0] && (
                      <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
                        <span>{chain.businessRecords[0].entity}</span>
                        <span>·</span>
                        <span>{chain.businessRecords[0].channel}</span>
                        <span>·</span>
                        <span className='font-mono'>
                          {chain.businessRecords[0].sourceBillFile}
                        </span>
                      </div>
                    )}
                  </div>

                  {chain.businessRecords.length === 0 ? (
                    <div className='rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground'>
                      当前单据未关联到业务交易层记录。
                    </div>
                  ) : (
                    <>
                      <div className='overflow-x-auto rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40'>
                              <TableHead className='text-xs'>交易日期</TableHead>
                              <TableHead className='text-xs'>订单号</TableHead>
                              <TableHead className='text-xs'>平台流水号</TableHead>
                              <TableHead className='text-xs'>SKU / 类型</TableHead>
                              <TableHead className='text-right text-xs'>
                                中台金额
                              </TableHead>
                              <TableHead className='text-right text-xs'>
                                平台金额
                              </TableHead>
                              <TableHead className='text-right text-xs'>
                                交易差异
                              </TableHead>
                              <TableHead className='text-xs'>业务状态</TableHead>
                              <TableHead className='text-xs'>结算批次</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {chain.businessRecords.map((b) => {
                              const isFocused =
                                chain.focusBusiness?.id === b.id
                              return (
                                <TableRow
                                  key={b.id}
                                  className={cn(
                                    isFocused && 'bg-primary/[0.04]'
                                  )}
                                >
                                  <TableCell className='font-mono text-xs whitespace-nowrap'>
                                    {b.tradeDate}
                                  </TableCell>
                                  <TableCell className='whitespace-nowrap'>
                                    <button
                                      type='button'
                                      onClick={() =>
                                        navigateTo(b.orderNo, 'business')
                                      }
                                      className='inline-flex items-center gap-1 font-mono text-xs font-semibold text-primary underline-offset-2 hover:underline'
                                    >
                                      {b.orderNo}
                                      <ArrowUpRight className='h-3 w-3 opacity-70' />
                                    </button>
                                  </TableCell>
                                  <TableCell className='font-mono text-xs text-muted-foreground whitespace-nowrap'>
                                    {b.platformTxNo ?? '缺失'}
                                  </TableCell>
                                  <TableCell className='text-xs whitespace-nowrap'>
                                    <span className='font-mono'>{b.sku}</span>
                                    <span className='ms-1.5 text-muted-foreground'>
                                      {b.eventType} ({b.bizQty}件)
                                    </span>
                                  </TableCell>
                                  <TableCell className='text-right font-mono text-xs tabular-nums'>
                                    {formatCurrencyAmount(
                                      b.bizAmount,
                                      b.currency
                                    )}
                                  </TableCell>
                                  <TableCell className='text-right font-mono text-xs tabular-nums'>
                                    {formatCurrencyAmount(
                                      b.platformAmount,
                                      b.currency
                                    )}
                                  </TableCell>
                                  <TableCell
                                    className={cn(
                                      'text-right font-mono text-xs font-medium tabular-nums',
                                      b.diffAmount !== null &&
                                        b.diffAmount !== 0
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-muted-foreground'
                                    )}
                                  >
                                    {formatCurrencyAmount(
                                      b.diffAmount,
                                      b.currency,
                                      true
                                    )}
                                  </TableCell>
                                  <TableCell className='whitespace-nowrap'>
                                    <StatusDot
                                      tone={getStatusTone(b.status)}
                                      label={b.status}
                                    />
                                  </TableCell>
                                  <TableCell className='whitespace-nowrap'>
                                    {b.relatedSettlementId ? (
                                      <button
                                        type='button'
                                        onClick={() =>
                                          navigateTo(
                                            b.relatedSettlementId!,
                                            'settlement'
                                          )
                                        }
                                        className='inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-medium text-primary hover:bg-muted/80'
                                      >
                                        {b.relatedSettlementId}
                                        <ArrowUpRight className='h-3 w-3' />
                                      </button>
                                    ) : (
                                      <span className='text-xs text-muted-foreground'>
                                        待出账
                                      </span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Notes & Cross-day audit trail */}
                      <div className='space-y-2'>
                        {chain.businessRecords.map((b) => (
                          <div
                            key={`note-${b.id}`}
                            className='rounded-lg border bg-muted/25 px-3.5 py-2.5 text-xs'
                          >
                            <div className='flex flex-wrap items-center gap-2 font-medium'>
                              <span className='font-mono'>{b.orderNo}</span>
                              <span className='text-muted-foreground'>
                                数据源：{b.omsSourceTable} ↔ {b.sourceBillFile}
                              </span>
                            </div>
                            <p className='mt-1 text-muted-foreground'>
                              {sanitizeDemoText(b.note)}
                            </p>
                            {b.crossDayAuditNote && (
                              <div className='mt-1.5 flex items-center gap-1.5 text-amber-700 dark:text-amber-300'>
                                <Clock className='h-3.5 w-3.5 shrink-0' />
                                <span>跨日留痕：{b.crossDayAuditNote}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              )}

              {activeLayer === 'settlement' && (
                <section className='space-y-4'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <Scale className='h-4 w-4 text-primary' />
                      <h3 className='text-sm font-semibold'>
                        ② 结算对账明细（账单批次层 · 规则重算）
                      </h3>
                    </div>
                    {chain.settlement && (
                      <div className='flex flex-wrap items-center gap-2.5'>
                        <StatusDot
                          tone={getStatusTone(chain.settlement.status)}
                          label={chain.settlement.status}
                        />
                        {chain.settlement.status === '结算差异' && (
                          <Button
                            type='button'
                            size='sm'
                            variant='destructive'
                            className='h-7 gap-1.5 px-3 text-xs'
                            onClick={() =>
                              handleAppealClick(
                                chain.settlement!.settlementId,
                                chain.settlement!.diffAmount,
                                chain.settlement!.currency
                              )
                            }
                          >
                            <ShieldAlert className='h-3.5 w-3.5' />
                            发起申诉（
                            {formatCurrencyAmount(
                              chain.settlement.diffAmount,
                              chain.settlement.currency,
                              true
                            )}
                            ）
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {!chain.settlement ? (
                    <div className='rounded-lg border border-dashed bg-muted/20 p-6 text-center'>
                      <Clock className='mx-auto mb-2 h-7 w-7 text-muted-foreground/70' />
                      <div className='flex items-center justify-center gap-2'>
                        <span className='text-sm font-medium'>
                          当前订单尚未出账
                        </span>
                        <StatusDot tone='neutral' label='待出账' />
                      </div>
                      <p className='mx-auto mt-1.5 max-w-lg text-xs text-muted-foreground'>
                        订单{' '}
                        <span className='font-mono font-medium text-foreground'>
                          {chain.focusBusiness?.orderNo ?? chain.primaryId}
                        </span>{' '}
                        尚未进入平台双周结算账单，系统严格遵循「未到周期不制造差异」原则，不生成虚拟结算记录。
                      </p>
                    </div>
                  ) : (
                    <>
                      {chain.settlement.status === '申诉中' && (
                        <div className='flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'>
                          <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
                          <div>
                            <span className='font-semibold'>
                              平台申诉已提交（申诉中）
                            </span>
                            ：本批次{' '}
                            <span className='font-mono font-semibold'>
                              {chain.settlement.settlementId}
                            </span>{' '}
                            针对{' '}
                            <span className='font-mono font-semibold'>
                              {chain.settlement.disputedOrderNo ?? '异常费项'}
                            </span>{' '}
                            的差异金额{' '}
                            <span className='font-mono font-semibold tabular-nums'>
                              {formatCurrencyAmount(
                                chain.settlement.diffAmount,
                                chain.settlement.currency,
                                true
                              )}
                            </span>{' '}
                            保持挂账保留，在平台实际赔付入账前不会改为「已对平」。
                          </div>
                        </div>
                      )}

                      {/* Batch metadata + KPI strip */}
                      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            结算批次号
                          </div>
                          <div className='mt-1 flex items-center gap-1'>
                            <button
                              type='button'
                              onClick={() =>
                                navigateTo(
                                  chain.settlement!.settlementId,
                                  'settlement'
                                )
                              }
                              className='font-mono text-sm font-semibold text-primary hover:underline'
                            >
                              {chain.settlement.settlementId}
                            </button>
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            出账日 {chain.settlement.billDate}
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            批次应结（规则重算）
                          </div>
                          <div className='mt-1 font-mono text-sm font-semibold tabular-nums'>
                            {formatCurrencyAmount(
                              chain.settlement.expectedAmount,
                              chain.settlement.currency
                            )}
                          </div>
                          <div className='mt-0.5 truncate text-[11px] text-muted-foreground'>
                            {chain.settlement.ruleBasisLabel}
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            批次实结（平台账单）
                          </div>
                          <div className='mt-1 font-mono text-sm font-semibold tabular-nums'>
                            {formatCurrencyAmount(
                              chain.settlement.actualAmount,
                              chain.settlement.currency
                            )}
                          </div>
                          <div className='mt-0.5 truncate font-mono text-[11px] text-muted-foreground'>
                            {chain.settlement.sourceBillFile}
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            结算差异（实结 - 应结）
                          </div>
                          <div
                            className={cn(
                              'mt-1 font-mono text-sm font-semibold tabular-nums',
                              chain.settlement.diffAmount !== 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            )}
                          >
                            {formatCurrencyAmount(
                              chain.settlement.diffAmount,
                              chain.settlement.currency,
                              true
                            )}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            账期 {chain.settlement.periodRange}
                          </div>
                        </div>
                      </div>

                      {/* Related orders & payouts quick-jump chips */}
                      <div className='flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-muted/25 px-3.5 py-2.5 text-xs'>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <span className='text-muted-foreground'>
                            包含订单：
                          </span>
                          {chain.settlement.orderNos.map((oid) => (
                            <button
                              key={oid}
                              type='button'
                              onClick={() => navigateTo(oid, 'business')}
                              className={cn(
                                'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-xs transition-colors hover:border-primary hover:text-primary',
                                chain.focusBusiness?.orderNo === oid
                                  ? 'border-primary/50 bg-primary/10 font-semibold text-primary'
                                  : 'bg-background'
                              )}
                            >
                              {oid}
                              <ArrowUpRight className='h-3 w-3 opacity-70' />
                            </button>
                          ))}
                        </div>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <span className='text-muted-foreground'>
                            关联打款：
                          </span>
                          {chain.settlement.payoutIds.map((pid) => (
                            <button
                              key={pid}
                              type='button'
                              onClick={() => navigateTo(pid, 'funding')}
                              className='inline-flex items-center gap-1 rounded border bg-background px-1.5 py-0.5 font-mono text-xs transition-colors hover:border-primary hover:text-primary'
                            >
                              {pid}
                              <ArrowUpRight className='h-3 w-3 opacity-70' />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Order-level subtotal callout when viewing from a single order */}
                      {chain.kind === 'order' &&
                        chain.focusBusiness &&
                        chain.orderFeeSummary && (
                          <div className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/[0.03] px-3.5 py-2.5 text-xs'>
                            <div className='font-medium'>
                              本单{' '}
                              <span className='font-mono font-semibold'>
                                {chain.focusBusiness.orderNo}
                              </span>{' '}
                              在批次{' '}
                              <span className='font-mono'>
                                {chain.settlement.settlementId}
                              </span>{' '}
                              中的结算小计：
                            </div>
                            <div className='flex flex-wrap items-center gap-3 font-mono tabular-nums'>
                              <span>
                                应结{' '}
                                {formatCurrencyAmount(
                                  chain.orderFeeSummary.expected,
                                  chain.currency
                                )}
                              </span>
                              <span>
                                实结{' '}
                                {formatCurrencyAmount(
                                  chain.orderFeeSummary.actual,
                                  chain.currency
                                )}
                              </span>
                              <span
                                className={cn(
                                  'font-semibold',
                                  chain.orderFeeSummary.diff !== 0
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                )}
                              >
                                差异{' '}
                                {formatCurrencyAmount(
                                  chain.orderFeeSummary.diff,
                                  chain.currency,
                                  true
                                )}
                              </span>
                            </div>
                          </div>
                        )}

                      {/* Fee lines table */}
                      <div className='overflow-x-auto rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40'>
                              <TableHead className='text-xs'>关联订单</TableHead>
                              <TableHead className='text-xs'>费用类目</TableHead>
                              <TableHead className='text-xs'>规则依据</TableHead>
                              <TableHead className='text-right text-xs'>
                                应结/应扣
                              </TableHead>
                              <TableHead className='text-right text-xs'>
                                平台实结/实扣
                              </TableHead>
                              <TableHead className='text-right text-xs'>
                                差异
                              </TableHead>
                              <TableHead className='text-xs'>说明</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {chain.settlement.feeLines.map((line) => {
                              const isDiff = line.diffAmount !== 0
                              const isFocusedOrder =
                                chain.focusBusiness &&
                                line.orderNo === chain.focusBusiness.orderNo
                              return (
                                <TableRow
                                  key={line.id}
                                  className={cn(
                                    isDiff
                                      ? 'bg-rose-50/60 dark:bg-rose-950/20'
                                      : isFocusedOrder
                                        ? 'bg-primary/[0.03]'
                                        : undefined
                                  )}
                                >
                                  <TableCell className='whitespace-nowrap'>
                                    {line.orderNo ? (
                                      <button
                                        type='button'
                                        onClick={() =>
                                          navigateTo(line.orderNo!, 'business')
                                        }
                                        className='inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline'
                                      >
                                        {line.orderNo}
                                        <ArrowUpRight className='h-3 w-3 opacity-70' />
                                      </button>
                                    ) : (
                                      <span className='text-xs text-muted-foreground'>
                                        批次级
                                      </span>
                                    )}
                                  </TableCell>
                                  <TableCell className='text-xs font-medium whitespace-nowrap'>
                                    {line.category}
                                  </TableCell>
                                  <TableCell className='text-xs text-muted-foreground'>
                                    {line.ruleBasis}
                                  </TableCell>
                                  <TableCell className='text-right font-mono text-xs tabular-nums'>
                                    {formatCurrencyAmount(
                                      line.expectedAmount,
                                      chain.currency
                                    )}
                                  </TableCell>
                                  <TableCell className='text-right font-mono text-xs tabular-nums'>
                                    {formatCurrencyAmount(
                                      line.actualAmount,
                                      chain.currency
                                    )}
                                  </TableCell>
                                  <TableCell
                                    className={cn(
                                      'text-right font-mono text-xs font-semibold tabular-nums',
                                      isDiff
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-muted-foreground'
                                    )}
                                  >
                                    {formatCurrencyAmount(
                                      line.diffAmount,
                                      chain.currency,
                                      true
                                    )}
                                  </TableCell>
                                  <TableCell className='text-xs text-muted-foreground'>
                                    {line.note ?? '—'}
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </div>

                      <div className='rounded-lg border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground'>
                        {sanitizeDemoText(chain.settlement.note)}
                      </div>
                    </>
                  )}
                </section>
              )}

              {activeLayer === 'funding' && (
                <section className='space-y-4'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <Landmark className='h-4 w-4 text-primary' />
                      <h3 className='text-sm font-semibold'>
                        ③ 资金对账明细（打款与银行流水层）
                      </h3>
                    </div>
                    {chain.settlement && (
                      <button
                        type='button'
                        onClick={() =>
                          navigateTo(
                            chain.settlement!.settlementId,
                            'settlement'
                          )
                        }
                        className='inline-flex items-center gap-1 rounded border bg-background px-2 py-0.5 font-mono text-xs text-primary hover:border-primary'
                      >
                        所属批次 {chain.settlement.settlementId}
                        <ArrowUpRight className='h-3 w-3' />
                      </button>
                    )}
                  </div>

                  {chain.fundingRecords.length === 0 ? (
                    <div className='rounded-lg border border-dashed bg-muted/20 p-6 text-center'>
                      <Clock className='mx-auto mb-2 h-7 w-7 text-muted-foreground/70' />
                      <div className='flex items-center justify-center gap-2'>
                        <span className='text-sm font-medium'>
                          尚未进入打款阶段
                        </span>
                        <StatusDot tone='neutral' label='待打款' />
                      </div>
                      <p className='mx-auto mt-1.5 max-w-lg text-xs text-muted-foreground'>
                        当前单据尚未出账打款，系统不生成 $0.00 虚拟打款记录，也不计入银行在途或资金短款。
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Strict Financial Guardrail Notice */}
                      {chain.kind === 'order' &&
                      chain.focusBusiness &&
                      chain.settlement ? (
                        <div className='flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'>
                          <Info className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
                          <p>
                            注意：银行流水证明批次{' '}
                            <span className='font-mono font-semibold'>
                              {chain.settlement.settlementId}
                            </span>{' '}
                            合计打款{' '}
                            <span className='font-mono font-semibold tabular-nums'>
                              {formatCurrencyAmount(
                                chain.batchPayoutTotal,
                                chain.currency
                              )}
                            </span>{' '}
                            {chain.batchArrivedTotal >= chain.batchPayoutTotal &&
                            chain.batchPayoutTotal > 0
                              ? '已足额到账'
                              : chain.batchArrivedTotal > 0
                                ? `已到账 ${formatCurrencyAmount(chain.batchArrivedTotal, chain.currency)}`
                                : '当前在途'}
                            ，不代表银行逐笔确认单笔订单{' '}
                            <span className='font-mono font-semibold'>
                              {chain.focusBusiness.orderNo}
                            </span>{' '}
                            的到账金额。
                          </p>
                        </div>
                      ) : (
                        <div className='flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200'>
                          <Info className='mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400' />
                          <p>
                            批次去重口径：银行流水按打款批次核对，批次{' '}
                            <span className='font-mono font-semibold'>
                              {chain.settlement?.settlementId ?? '当前批次'}
                            </span>{' '}
                            合计打款严格去重为{' '}
                            <span className='font-mono font-semibold tabular-nums'>
                              {formatCurrencyAmount(
                                chain.batchPayoutTotal,
                                chain.currency
                              )}
                            </span>
                            （已到账{' '}
                            <span className='font-mono font-semibold tabular-nums'>
                              {formatCurrencyAmount(
                                chain.batchArrivedTotal,
                                chain.currency
                              )}
                            </span>
                            ），不会因多笔拆款或多单关联而重复累计。
                          </p>
                        </div>
                      )}

                      {/* Batch Funding Summary Strip */}
                      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            批次合计打款（去重）
                          </div>
                          <div className='mt-1 font-mono text-sm font-semibold tabular-nums'>
                            {formatCurrencyAmount(
                              chain.batchPayoutTotal,
                              chain.currency
                            )}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            共 {chain.fundingRecords.length} 笔打款指令
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            银行累计到账
                          </div>
                          <div className='mt-1 font-mono text-sm font-semibold text-emerald-600 tabular-nums dark:text-emerald-400'>
                            {formatCurrencyAmount(
                              chain.batchArrivedTotal,
                              chain.currency
                            )}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            {chain.fundingRecords[0]?.bankAccount}
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            未到账 / 在途
                          </div>
                          <div
                            className={cn(
                              'mt-1 font-mono text-sm font-semibold tabular-nums',
                              chain.batchUnarrivedTotal > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-muted-foreground'
                            )}
                          >
                            {formatCurrencyAmount(
                              chain.batchUnarrivedTotal,
                              chain.currency
                            )}
                          </div>
                          <div className='mt-0.5 text-[11px] text-muted-foreground'>
                            截至 {snapshot.asOfDate}
                          </div>
                        </div>
                        <div className='rounded-lg border bg-card p-3'>
                          <div className='text-[11px] text-muted-foreground'>
                            覆盖订单
                          </div>
                          <div className='mt-1.5 flex flex-wrap gap-1'>
                            {(
                              chain.settlement?.orderNos ??
                              chain.fundingRecords[0]?.relatedOrderNos ??
                              []
                            ).map((oid) => (
                              <button
                                key={oid}
                                type='button'
                                onClick={() => navigateTo(oid, 'business')}
                                className='inline-flex items-center gap-0.5 rounded border bg-background px-1.5 py-0.5 font-mono text-[11px] font-medium hover:border-primary hover:text-primary'
                              >
                                {oid}
                                <ArrowUpRight className='h-2.5 w-2.5' />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Payouts & Bank Allocations Breakdown */}
                      <div className='space-y-3'>
                        {chain.fundingRecords.map((f) => {
                          const isFocusedPayout =
                            chain.focusFunding?.id === f.id
                          return (
                            <div
                              key={f.id}
                              className={cn(
                                'rounded-lg border bg-card p-4 transition-colors',
                                isFocusedPayout &&
                                  'border-primary/50 ring-1 ring-primary/20'
                              )}
                            >
                              <div className='flex flex-wrap items-start justify-between gap-2'>
                                <div className='space-y-1'>
                                  <div className='flex flex-wrap items-center gap-2'>
                                    <button
                                      type='button'
                                      onClick={() =>
                                        navigateTo(
                                          f.payoutId ?? f.id,
                                          'funding'
                                        )
                                      }
                                      className='inline-flex items-center gap-1 font-mono text-sm font-semibold text-primary hover:underline'
                                    >
                                      {f.payoutId ?? f.id}
                                      <ArrowUpRight className='h-3.5 w-3.5' />
                                    </button>
                                    <span className='text-xs text-muted-foreground'>
                                      {f.progressStatus}
                                    </span>
                                    <StatusDot
                                      tone={getStatusTone(f.reconStatus)}
                                      label={f.reconStatus}
                                    />
                                  </div>
                                  <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
                                    <span>打款日 {f.payoutDate}</span>
                                    <span>·</span>
                                    <span>预计到账 {f.expectedArrivalDate}</span>
                                    <span>·</span>
                                    <span className='inline-flex items-center gap-1'>
                                      <Building2 className='h-3 w-3' />
                                      {f.bankAccount}
                                    </span>
                                  </div>
                                </div>

                                <div className='flex items-center gap-4 text-right font-mono text-xs tabular-nums'>
                                  <div>
                                    <div className='text-[11px] text-muted-foreground'>
                                      指令打款
                                    </div>
                                    <div className='font-semibold'>
                                      {formatCurrencyAmount(
                                        f.payoutAmount,
                                        f.currency
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <div className='text-[11px] text-muted-foreground'>
                                      银行实到
                                    </div>
                                    <div className='font-semibold text-emerald-600 dark:text-emerald-400'>
                                      {formatCurrencyAmount(
                                        f.arrivedAmount,
                                        f.currency
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <div className='text-[11px] text-muted-foreground'>
                                      未到账
                                    </div>
                                    <div
                                      className={cn(
                                        'font-semibold',
                                        (f.unarrivedAmount ?? 0) > 0
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-muted-foreground'
                                      )}
                                    >
                                      {formatCurrencyAmount(
                                        f.unarrivedAmount,
                                        f.currency
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <p className='mt-2 text-xs text-muted-foreground'>
                                {sanitizeDemoText(f.note)}
                              </p>

                              {/* Nested Bank Statement Allocations */}
                              <div className='mt-3 border-t pt-3'>
                                <div className='mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground'>
                                  <FileSpreadsheet className='h-3.5 w-3.5' />
                                  银行入账流水匹配明细
                                </div>
                                {f.bankAllocations.length === 0 ? (
                                  <div className='rounded border border-dashed bg-muted/20 px-3 py-2 text-xs text-muted-foreground'>
                                    截至 {snapshot.asOfDate}{' '}
                                    尚未收到银行入账流水（预计{' '}
                                    {f.expectedArrivalDate}{' '}
                                    到账，未逾期不记短款）。
                                  </div>
                                ) : (
                                  <div className='space-y-1.5'>
                                    {f.bankAllocations.map((alloc) => {
                                      const isFocusedBank =
                                        chain.focusBankTxn?.bankTxnId ===
                                        alloc.bankTxnId
                                      return (
                                        <div
                                          key={alloc.bankTxnId}
                                          className={cn(
                                            'flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs',
                                            isFocusedBank
                                              ? 'border-primary/50 bg-primary/[0.04]'
                                              : 'bg-muted/20'
                                          )}
                                        >
                                          <div className='space-y-0.5'>
                                            <div className='flex flex-wrap items-center gap-2'>
                                              <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
                                              <button
                                                type='button'
                                                onClick={() =>
                                                  navigateTo(
                                                    alloc.bankTxnId,
                                                    'funding'
                                                  )
                                                }
                                                className='inline-flex items-center gap-1 font-mono font-semibold text-primary hover:underline'
                                              >
                                                {alloc.bankTxnId}
                                                <ArrowUpRight className='h-3 w-3' />
                                              </button>
                                              <span className='font-mono text-muted-foreground'>
                                                {alloc.arrivedDate}
                                              </span>
                                              <span className='font-mono text-[11px] text-muted-foreground'>
                                                ({alloc.bankStatementFile})
                                              </span>
                                            </div>
                                            <div className='text-[11px] text-muted-foreground'>
                                              {alloc.note}
                                            </div>
                                          </div>
                                          <div className='font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-300'>
                                            +
                                            {formatCurrencyAmount(
                                              alloc.allocatedAmount,
                                              alloc.currency
                                            )}
                                          </div>
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}
                </section>
              )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
