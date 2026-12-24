import { useEffect, useMemo, useRef, useState } from 'react'
import { MixerHorizontalIcon } from '@radix-ui/react-icons'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  History,
  Layers,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatUsd, getChannelBadgeClass } from '../utils'
import {
  type AccountingPeriodStatus,
  type ErpDeliveryStatus,
  type ErpPostingStatus,
  type LedgerVoucher,
  type PlatformAuditStatus,
  type VoucherEntryLine,
} from '../voucher-center-data'

export interface VoucherLedgerProps {
  vouchers: LedgerVoucher[]
  selectedVoucherId: string | null
  onSelectVoucherId: (id: string | null) => void
  onUpdateVoucher: (
    id: string,
    updater: (v: LedgerVoucher) => LedgerVoucher
  ) => void
  onInitiateAdjustment: (voucher: LedgerVoucher) => void
  statusFilterOverride?: 'all' | 'pending_review' | 'delivery_issue' | 'posted'
  onClearFilterOverride?: () => void
}

type LedgerStatusFilter =
  | 'all'
  | 'pending_review'
  | 'ready_to_push'
  | 'delivery_issue'
  | 'posted'

type DetailTabKey = 'entries' | 'evidences' | 'flow' | 'sources'

interface ColumnVisibility {
  postingDate: boolean
  channel: boolean
  voucherType: boolean
  summary: boolean
  amount: boolean
  progress: boolean
  erpRef: boolean
  diff: boolean
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  postingDate: true,
  channel: true,
  voucherType: true,
  summary: true,
  amount: true,
  progress: true,
  erpRef: true,
  diff: true,
}

const COLUMN_LABELS: Record<keyof ColumnVisibility, string> = {
  postingDate: '入账日期',
  channel: '渠道',
  voucherType: '类型',
  summary: '摘要',
  amount: '借贷金额 (USD)',
  progress: '当前进度',
  erpRef: 'ERP 标识',
  diff: '关联差异',
}

const STATUS_FILTER_LABELS: Record<LedgerStatusFilter, string> = {
  all: '全部状态',
  pending_review: '待平台审核',
  ready_to_push: '可推送 ERP',
  delivery_issue: '推送异常或结果未知',
  posted: '已核实记账',
}

function nowTimestamp(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function getUnifiedProgressBadge(voucher: LedgerVoucher): {
  label: string
  className: string
} {
  if (voucher.periodStatus === '关闭') {
    return {
      label: '期间已关闭',
      className:
        'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    }
  }
  if (voucher.erpPostingStatus === '已冲销') {
    return {
      label: '已冲销',
      className:
        'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    }
  }
  if (voucher.erpPostingStatus === '已记账') {
    return {
      label: '已核实记账',
      className:
        'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    }
  }
  if (voucher.deliveryStatus === '结果未知') {
    return {
      label: '结果未知 · 需查原请求',
      className:
        'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    }
  }
  if (voucher.deliveryStatus === '失败') {
    return {
      label: '推送失败',
      className:
        'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    }
  }
  if (voucher.deliveryStatus === '发送中') {
    return {
      label: '发送中',
      className:
        'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    }
  }
  if (voucher.deliveryStatus === '已接收') {
    return {
      label: 'ERP 已创建 · 待核实',
      className:
        'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
    }
  }
  if (voucher.platformStatus === '已作废') {
    return {
      label: '已作废',
      className:
        'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-400',
    }
  }
  if (voucher.platformStatus === '已退回') {
    return {
      label: '已退回',
      className:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    }
  }
  if (voucher.platformStatus === '已审核') {
    return {
      label: '已审核 · 待推送',
      className:
        'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    }
  }
  if (voucher.platformStatus === '待审核') {
    return {
      label: '待审核',
      className:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    }
  }
  return {
    label: '草稿',
    className:
      'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  }
}

function getPlatformStatusClass(status: PlatformAuditStatus): string {
  switch (status) {
    case '已审核':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '待审核':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case '已退回':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '草稿':
    case '已作废':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
  }
}

function getDeliveryStatusClass(status: ErpDeliveryStatus): string {
  switch (status) {
    case '已接收':
      return 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
    case '发送中':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300'
    case '结果未知':
    case '失败':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '未推送':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
  }
}

function getErpPostingStatusClass(status: ErpPostingStatus): string {
  switch (status) {
    case '已记账':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '已冲销':
      return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300'
    case '未确认':
    case '未记账':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
  }
}

function getPeriodStatusClass(status: AccountingPeriodStatus): string {
  switch (status) {
    case '开放':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case '关闭':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
    case '状态未知':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
  }
}

function formatOpenDiffLabel(voucher: LedgerVoucher): {
  text: string
  className: string
} | null {
  if (
    !voucher.openDiffAmountUsd ||
    voucher.openDiffAmountUsd <= 0 ||
    voucher.diffStatus === '已关闭'
  ) {
    return null
  }
  const amt = `$${voucher.openDiffAmountUsd.toLocaleString('en-US', {
    minimumFractionDigits: voucher.openDiffAmountUsd % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
  const statusSuffix = voucher.diffStatus ? ` · ${voucher.diffStatus}` : ''
  if (voucher.openDiffDirection === '多收暂收') {
    return {
      text: `多收 ${amt}${statusSuffix}`,
      className:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    }
  }
  if (voucher.openDiffDirection === '剩余应收') {
    return {
      text: `少收 ${amt}${statusSuffix}`,
      className:
        'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    }
  }
  return {
    text: `争议 ${amt}${statusSuffix}`,
    className:
      'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300',
  }
}

function matchesStatusFilter(
  voucher: LedgerVoucher,
  filter: LedgerStatusFilter
): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'pending_review':
      return (
        voucher.platformStatus === '草稿' ||
        voucher.platformStatus === '待审核' ||
        voucher.platformStatus === '已退回'
      )
    case 'ready_to_push':
      return (
        voucher.platformStatus === '已审核' &&
        voucher.deliveryStatus === '未推送' &&
        voucher.periodStatus !== '关闭' &&
        voucher.erpPostingStatus !== '已记账'
      )
    case 'delivery_issue':
      return (
        voucher.deliveryStatus === '结果未知' ||
        voucher.deliveryStatus === '失败' ||
        voucher.deliveryStatus === '发送中'
      )
    case 'posted':
      return voucher.erpPostingStatus === '已记账'
  }
}

function matchesSearchQuery(voucher: LedgerVoucher, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return true

  const directFields = [
    voucher.voucherNo,
    voucher.erpVoucherId,
    voucher.officialVoucherNo,
    voucher.tradeId,
    voucher.sourceBatchNo,
    voucher.relatedExceptionNo,
    voucher.relatedOriginalVoucherNo,
    voucher.relatedAdjustmentId,
    voucher.summary,
  ]

  if (directFields.some((f) => f?.toLowerCase().includes(q))) {
    return true
  }

  if (voucher.sourceDocRefs.some((ref) => ref.toLowerCase().includes(q))) {
    return true
  }

  if (
    voucher.sourceSamples.some(
      (s) =>
        s.orderNo.toLowerCase().includes(q) ||
        s.platformTxNo.toLowerCase().includes(q) ||
        s.sku.toLowerCase().includes(q) ||
        s.note?.toLowerCase().includes(q)
    )
  ) {
    return true
  }

  return false
}

export function VoucherLedger({
  vouchers,
  selectedVoucherId,
  onSelectVoucherId,
  onUpdateVoucher,
  onInitiateAdjustment,
  statusFilterOverride,
  onClearFilterOverride,
}: VoucherLedgerProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [localStatusFilter, setLocalStatusFilter] =
    useState<LedgerStatusFilter>('all')
  const [visibleCols, setVisibleCols] =
    useState<ColumnVisibility>(DEFAULT_COLUMNS)

  // Detail drawer state
  const [queryingVoucherId, setQueryingVoucherId] = useState<string | null>(
    null
  )

  const timersRef = useRef<number[]>([])

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id))
      timersRef.current = []
    }
  }, [])

  const effectiveStatusFilter: LedgerStatusFilter =
    statusFilterOverride && statusFilterOverride !== 'all'
      ? statusFilterOverride
      : localStatusFilter

  const filteredVouchers = useMemo(() => {
    return vouchers.filter(
      (v) =>
        matchesStatusFilter(v, effectiveStatusFilter) &&
        matchesSearchQuery(v, searchQuery)
    )
  }, [vouchers, effectiveStatusFilter, searchQuery])

  const selectedVoucher = useMemo(
    () => vouchers.find((v) => v.id === selectedVoucherId) ?? null,
    [vouchers, selectedVoucherId]
  )

  const handleStatusFilterChange = (val: string) => {
    const next = val as LedgerStatusFilter
    setLocalStatusFilter(next)
    if (statusFilterOverride && statusFilterOverride !== 'all') {
      onClearFilterOverride?.()
    }
  }

  const handleClearOverride = () => {
    setLocalStatusFilter('all')
    onClearFilterOverride?.()
  }

  // --- Workflow Actions ---
  const handleApprovePlatform = (voucher: LedgerVoucher) => {
    onUpdateVoucher(voucher.id, (v) => ({
      ...v,
      platformStatus: '已审核',
      flowLogs: [
        ...v.flowLogs,
        {
          id: `fl-app-${Date.now()}`,
          time: nowTimestamp(),
          actor: '财务主管 · 王琳',
          action: '平台审核通过',
          detail:
            '已完成平台侧凭证复核（仅更新平台审核状态，未自动推送财务 ERP）',
        },
      ],
    }))
    toast.success(`凭证 ${voucher.voucherNo} 已平台审核通过`, {
      description: '已进入「可推送 ERP」状态，请确认后另行发起异步推送。',
    })
  }

  const handleRejectPlatform = (voucher: LedgerVoucher, reason: string) => {
    const trimmed = reason.trim()
    if (!trimmed) {
      toast.error('请填写退回修订原因')
      return false
    }
    onUpdateVoucher(voucher.id, (v) => ({
      ...v,
      platformStatus: '已退回',
      flowLogs: [
        ...v.flowLogs,
        {
          id: `fl-rej-${Date.now()}`,
          time: nowTimestamp(),
          actor: '财务主管 · 王琳',
          action: '退回修订',
          detail: `退回原因：${trimmed}`,
        },
      ],
    }))
    toast.warning(`凭证 ${voucher.voucherNo} 已退回修订`, {
      description: trimmed,
    })
    return true
  }

  const handleResubmitPlatform = (voucher: LedgerVoucher) => {
    onUpdateVoucher(voucher.id, (v) => ({
      ...v,
      platformStatus: '待审核',
      flowLogs: [
        ...v.flowLogs,
        {
          id: `fl-resub-${Date.now()}`,
          time: nowTimestamp(),
          actor: '应收会计 · 陈明',
          action: '重新提交审核',
          detail: '已按退回意见修订完成，重新提交财务主管复核',
        },
      ],
    }))
    toast.success(`凭证 ${voucher.voucherNo} 已重新提交平台审核`)
  }

  const deriveDeterministicErpId = (voucherNo: string, offset = 0): string => {
    let hash = 0
    for (let i = 0; i < voucherNo.length; i += 1) {
      hash = (hash * 31 + voucherNo.charCodeAt(i)) % 89
    }
    return String(884 + ((hash + offset) % 89))
  }

  const handleAsyncPushErp = (voucher: LedgerVoucher) => {
    if (
      voucher.periodStatus === '关闭' ||
      voucher.erpPostingStatus === '已记账' ||
      voucher.deliveryStatus === '结果未知' ||
      voucher.deliveryStatus === '发送中'
    ) {
      return
    }

    const generatedTradeId =
      voucher.tradeId ||
      `TRD-${voucher.postingDate.replace(/-/g, '')}-${voucher.voucherNo.slice(-3)}-${String(Date.now()).slice(-3)}`
    const assignedErpId =
      voucher.erpVoucherId || deriveDeterministicErpId(voucher.voucherNo)

    onUpdateVoucher(voucher.id, (v) => ({
      ...v,
      deliveryStatus: '发送中',
      tradeId: generatedTradeId,
      erpReceiptNote: `正在异步推送至财务 ERP（请求号 ${generatedTradeId}），等待终态回执...`,
      flowLogs: [
        ...v.flowLogs,
        {
          id: `fl-push-${Date.now()}`,
          time: nowTimestamp(),
          actor: '系统异步推送',
          action: '发起 ERP 异步推送',
          detail: `已生成请求编号 ${generatedTradeId}，等待 ERP 异步接口返回终态回执`,
        },
      ],
    }))

    const timerId = window.setTimeout(() => {
      onUpdateVoucher(voucher.id, (v) => ({
        ...v,
        deliveryStatus: '已接收',
        erpVoucherId: assignedErpId,
        erpPostingStatus: '未确认',
        erpReceiptNote: `ERP 异步接口返回新增成功（ID ${assignedErpId}），尚未取得正式记账字号；关联差异保持原状态不自动清账，需财务核实记账。`,
        flowLogs: [
          ...v.flowLogs,
          {
            id: `fl-ack-${Date.now()}`,
            time: nowTimestamp(),
            actor: '系统异步推送',
            action: '收到 ERP 异步回执（已创建）',
            detail: `请求号 ${generatedTradeId} 返回 ERP 凭证 ID ${assignedErpId}；仅代表接口新增成功，仍需财务核实记账`,
          },
        ],
      }))
      toast.success(`ERP 已创建 · ID ${assignedErpId}（模拟）`, {
        duration: 2800,
        description: '差异仍保持原状态不自动清账，需财务核实记账。',
      })
    }, 800)

    timersRef.current.push(timerId)
  }

  const handleSimulatePushTimeout = (voucher: LedgerVoucher) => {
    if (
      voucher.periodStatus === '关闭' ||
      voucher.erpPostingStatus === '已记账' ||
      voucher.deliveryStatus === '发送中'
    ) {
      return
    }

    const generatedTradeId =
      voucher.tradeId ||
      `TRD-${voucher.postingDate.replace(/-/g, '')}-TMO-${String(Date.now()).slice(-3)}`

    onUpdateVoucher(voucher.id, (v) => ({
      ...v,
      deliveryStatus: '发送中',
      tradeId: generatedTradeId,
      erpReceiptNote: `正在异步推送至财务 ERP（请求号 ${generatedTradeId}）...`,
      flowLogs: [
        ...v.flowLogs,
        {
          id: `fl-tmo-start-${Date.now()}`,
          time: nowTimestamp(),
          actor: '系统异步推送',
          action: '发起 ERP 异步推送（超时演练）',
          detail: `请求编号 ${generatedTradeId}，等待 ERP 回执`,
        },
      ],
    }))

    const timerId = window.setTimeout(() => {
      onUpdateVoucher(voucher.id, (v) => ({
        ...v,
        deliveryStatus: '结果未知',
        erpReceiptNote: `接口调用超时（未收到终态回执）。严禁直接重推，请先按原请求编号 ${generatedTradeId} 查询 ERP 落单结果。`,
        flowLogs: [
          ...v.flowLogs,
          {
            id: `fl-tmo-end-${Date.now()}`,
            time: nowTimestamp(),
            actor: '系统异步推送',
            action: '调用 ERP 超时（结果未知）',
            detail: `已保留原请求编号 ${generatedTradeId} 并锁定重推，需先按原请求号查询 ERP 结果`,
          },
        ],
      }))
      toast.warning('推送超时 · 结果未知（模拟）', {
        description: `已锁定重推防止重复记账，请使用原请求号 ${generatedTradeId} 查询 ERP 结果。`,
      })
    }, 650)

    timersRef.current.push(timerId)
  }

  const handleQueryUnknownResult = (voucher: LedgerVoucher) => {
    if (queryingVoucherId === voucher.id) return
    setQueryingVoucherId(voucher.id)
    const tradeId = voucher.tradeId ?? 'TRD-UNKNOWN'

    const resolvedErpId =
      voucher.voucherNo === 'VCH-20260218-009'
        ? '891'
        : voucher.erpVoucherId || deriveDeterministicErpId(voucher.voucherNo, 7)

    const timerId = window.setTimeout(() => {
      onUpdateVoucher(voucher.id, (v) => ({
        ...v,
        deliveryStatus: '已接收',
        erpVoucherId: resolvedErpId,
        erpPostingStatus: '未确认',
        erpReceiptNote: `按原请求编号 ${tradeId} 查明 ERP 已落单（ID ${resolvedErpId}），未生成第二张重复凭证；待财务核实记账。`,
        flowLogs: [
          ...v.flowLogs,
          {
            id: `fl-qry-${Date.now()}`,
            time: nowTimestamp(),
            actor: '系统幂等查询',
            action: '按原请求号查明 ERP 已落单',
            detail: `原请求号 ${tradeId} 对应 ERP 凭证 ID ${resolvedErpId}，已直接同步为「已接收」，未产生重复凭证`,
          },
        ],
      }))
      setQueryingVoucherId((curr) => (curr === voucher.id ? null : curr))
      toast.success(`已查明 ERP 落单结果 · ID ${resolvedErpId}`, {
        duration: 2800,
        description: `复用原请求号 ${tradeId} 确认已创建，避免生成重复凭证。`,
      })
    }, 800)

    timersRef.current.push(timerId)
  }

  const handleVerifyErpPosted = (voucher: LedgerVoucher) => {
    const suffix = voucher.erpVoucherId
      ? voucher.erpVoucherId.padStart(4, '0')
      : '0192'
    const officialNo = `记-202602-${suffix === '0884' ? '0192' : suffix}`

    onUpdateVoucher(voucher.id, (v) => ({
      ...v,
      erpPostingStatus: '已记账',
      officialVoucherNo: officialNo,
      erpReceiptNote: `财务已核实 ERP 正式记账（正式字号 ${officialNo}），区别于接口新增回执。`,
      flowLogs: [
        ...v.flowLogs,
        {
          id: `fl-post-${Date.now()}`,
          time: nowTimestamp(),
          actor: '财务主管 · 王琳',
          action: '财务核验确认已记账',
          detail: `核实 ERP 正式凭证字号 ${officialNo}，后续若需变更仅允许发起调整或冲销`,
        },
      ],
    }))
    toast.success(`已确认正式记账 · ${officialNo}`, {
      description: '状态已更新为「已核实记账」，后续不可直接覆盖改写。',
    })
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className='space-y-3'>
        {/* 顶部筛选栏（紧凑单行） */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-1 flex-wrap items-center gap-2'>
            <div className='relative min-w-[260px] flex-1 max-w-md'>
              <Search className='pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='搜凭证号 / ERP ID / 正式字号 / 批次号 / 订单或回单号...'
                className='h-8 pl-8 pr-7 text-xs'
              />
              {searchQuery && (
                <button
                  type='button'
                  onClick={() => setSearchQuery('')}
                  className='absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                  aria-label='清空搜索'
                >
                  <X className='h-3.5 w-3.5' />
                </button>
              )}
            </div>

            <Select
              value={effectiveStatusFilter}
              onValueChange={handleStatusFilterChange}
            >
              <SelectTrigger className='h-8 w-[180px] text-xs'>
                <SelectValue placeholder='全部状态' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>全部状态</SelectItem>
                <SelectItem value='pending_review'>待平台审核</SelectItem>
                <SelectItem value='ready_to_push'>可推送 ERP</SelectItem>
                <SelectItem value='delivery_issue'>
                  推送异常或结果未知
                </SelectItem>
                <SelectItem value='posted'>已核实记账</SelectItem>
              </SelectContent>
            </Select>

            {statusFilterOverride && statusFilterOverride !== 'all' && (
              <Button
                variant='secondary'
                size='sm'
                onClick={handleClearOverride}
                className='h-8 gap-1 px-2.5 text-xs'
              >
                <span>
                  联动筛选：{STATUS_FILTER_LABELS[statusFilterOverride]}
                </span>
                <X className='h-3.5 w-3.5' />
              </Button>
            )}

            <span className='text-xs text-muted-foreground'>
              共 {filteredVouchers.length} 条凭证
            </span>
          </div>

          {/* 右侧列设置 */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm' className='h-8 gap-1.5 text-xs'>
                <MixerHorizontalIcon className='h-3.5 w-3.5' />
                列设置
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel className='text-xs'>
                显示数据列
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {(Object.keys(COLUMN_LABELS) as Array<keyof ColumnVisibility>).map(
                (key) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={visibleCols[key]}
                    onCheckedChange={(checked) =>
                      setVisibleCols((prev) => ({
                        ...prev,
                        [key]: Boolean(checked),
                      }))
                    }
                    className='text-xs'
                  >
                    {COLUMN_LABELS[key]}
                  </DropdownMenuCheckboxItem>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* 主表格：严格单行原子列 */}
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='whitespace-nowrap'>凭证号</TableHead>
                {visibleCols.postingDate && (
                  <TableHead className='whitespace-nowrap'>入账日期</TableHead>
                )}
                {visibleCols.channel && (
                  <TableHead className='whitespace-nowrap'>渠道</TableHead>
                )}
                {visibleCols.voucherType && (
                  <TableHead className='whitespace-nowrap'>类型</TableHead>
                )}
                {visibleCols.summary && (
                  <TableHead className='whitespace-nowrap'>摘要</TableHead>
                )}
                {visibleCols.amount && (
                  <TableHead className='whitespace-nowrap text-right'>
                    借贷金额 (USD)
                  </TableHead>
                )}
                {visibleCols.progress && (
                  <TableHead className='whitespace-nowrap'>当前进度</TableHead>
                )}
                {visibleCols.erpRef && (
                  <TableHead className='whitespace-nowrap'>ERP 标识</TableHead>
                )}
                {visibleCols.diff && (
                  <TableHead className='whitespace-nowrap'>关联差异</TableHead>
                )}
                <TableHead className='sticky right-0 w-[56px] whitespace-nowrap bg-card text-right shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.12)]'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVouchers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className='h-24 text-center text-sm text-muted-foreground'
                  >
                    未找到符合条件的凭证记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredVouchers.map((voucher) => {
                  const progress = getUnifiedProgressBadge(voucher)
                  const diffInfo = formatOpenDiffLabel(voucher)
                  const erpDisplay = voucher.officialVoucherNo
                    ? voucher.officialVoucherNo
                    : voucher.erpVoucherId
                      ? `ERP ID ${voucher.erpVoucherId}`
                      : '—'
                  const isClosedOrPosted =
                    voucher.periodStatus === '关闭' ||
                    voucher.erpPostingStatus === '已记账'
                  const canApprove =
                    !isClosedOrPosted &&
                    (voucher.platformStatus === '草稿' ||
                      voucher.platformStatus === '待审核')
                  const canPush =
                    !isClosedOrPosted &&
                    voucher.platformStatus === '已审核' &&
                    (voucher.deliveryStatus === '未推送' ||
                      voucher.deliveryStatus === '失败')
                  const isUnknown =
                    !isClosedOrPosted && voucher.deliveryStatus === '结果未知'
                  const canVerifyPosted =
                    !isClosedOrPosted &&
                    voucher.deliveryStatus === '已接收' &&
                    voucher.erpPostingStatus !== '已记账'

                  return (
                    <TableRow
                      key={voucher.id}
                      onClick={() => onSelectVoucherId(voucher.id)}
                      className={cn(
                        'cursor-pointer',
                        selectedVoucherId === voucher.id && 'bg-muted/60'
                      )}
                    >
                      <TableCell className='whitespace-nowrap font-mono text-xs font-medium text-primary'>
                        {voucher.voucherNo}
                      </TableCell>
                      {visibleCols.postingDate && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {voucher.postingDate}
                        </TableCell>
                      )}
                      {visibleCols.channel && (
                        <TableCell className='whitespace-nowrap text-xs'>
                          {voucher.channel}
                        </TableCell>
                      )}
                      {visibleCols.voucherType && (
                        <TableCell className='whitespace-nowrap text-xs text-muted-foreground'>
                          {voucher.voucherType}
                        </TableCell>
                      )}
                      {visibleCols.summary && (
                        <TableCell className='max-w-[240px] whitespace-nowrap text-xs'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='block max-w-[240px] truncate'>
                                {voucher.summary}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent
                              side='top'
                              className='max-w-sm text-xs'
                            >
                              {voucher.summary}
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}
                      {visibleCols.amount && (
                        <TableCell className='whitespace-nowrap text-right font-mono text-xs font-medium tabular-nums'>
                          {formatUsd(voucher.totalDebitUsd)}
                        </TableCell>
                      )}
                      {visibleCols.progress && (
                        <TableCell className='whitespace-nowrap'>
                          <Badge
                            variant='outline'
                            className={cn(
                              'whitespace-nowrap font-normal',
                              progress.className
                            )}
                          >
                            {progress.label}
                          </Badge>
                        </TableCell>
                      )}
                      {visibleCols.erpRef && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {erpDisplay}
                        </TableCell>
                      )}
                      {visibleCols.diff && (
                        <TableCell className='whitespace-nowrap text-xs'>
                          {diffInfo ? (
                            <Badge
                              variant='outline'
                              className={cn(
                                'whitespace-nowrap font-normal',
                                diffInfo.className
                              )}
                            >
                              {diffInfo.text}
                            </Badge>
                          ) : (
                            <span className='text-muted-foreground'>—</span>
                          )}
                        </TableCell>
                      )}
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
                              aria-label='凭证操作'
                            >
                              <MoreHorizontal className='h-4 w-4' />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-48'>
                            <DropdownMenuItem
                              onClick={() => onSelectVoucherId(voucher.id)}
                            >
                              <Eye className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                              查看凭证详情
                            </DropdownMenuItem>
                            {canApprove && (
                              <DropdownMenuItem
                                onClick={() => handleApprovePlatform(voucher)}
                              >
                                <CheckCircle2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                平台审核通过
                              </DropdownMenuItem>
                            )}
                            {canPush && (
                              <DropdownMenuItem
                                onClick={() => handleAsyncPushErp(voucher)}
                              >
                                <Send className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                推送至财务 ERP
                              </DropdownMenuItem>
                            )}
                            {isUnknown && (
                              <DropdownMenuItem
                                onClick={() => {
                                  onSelectVoucherId(voucher.id)
                                  handleQueryUnknownResult(voucher)
                                }}
                              >
                                <FileSearch className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                按原请求号查询结果
                              </DropdownMenuItem>
                            )}
                            {canVerifyPosted && (
                              <DropdownMenuItem
                                onClick={() => handleVerifyErpPosted(voucher)}
                              >
                                <FileCheck2 className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                模拟财务核验记账
                              </DropdownMenuItem>
                            )}
                            {isClosedOrPosted && (
                              <DropdownMenuItem
                                onClick={() => onInitiateAdjustment(voucher)}
                              >
                                <RotateCcw className='mr-2 h-4 w-4 shrink-0 text-muted-foreground' />
                                发起调整 / 冲销
                              </DropdownMenuItem>
                            )}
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

        {/* 75vw 右侧详情抽屉 */}
        <Sheet
          open={Boolean(selectedVoucher)}
          onOpenChange={(open) => {
            if (!open) onSelectVoucherId(null)
          }}
        >
          <SheetContent
            side='right'
            className='flex w-full flex-col gap-0 overflow-hidden p-0 sm:w-3/4 sm:max-w-[75vw]'
          >
            {selectedVoucher && (
              <VoucherDetailContent
                key={selectedVoucher.id}
                voucher={selectedVoucher}
                isQueryingErp={queryingVoucherId === selectedVoucher.id}
                onApprovePlatform={handleApprovePlatform}
                onRejectPlatform={handleRejectPlatform}
                onResubmitPlatform={handleResubmitPlatform}
                onAsyncPushErp={handleAsyncPushErp}
                onSimulatePushTimeout={handleSimulatePushTimeout}
                onQueryUnknownResult={handleQueryUnknownResult}
                onVerifyErpPosted={handleVerifyErpPosted}
                onInitiateAdjustment={onInitiateAdjustment}
              />
            )}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  )
}

interface VoucherDetailContentProps {
  voucher: LedgerVoucher
  isQueryingErp: boolean
  onApprovePlatform: (v: LedgerVoucher) => void
  onRejectPlatform: (v: LedgerVoucher, reason: string) => boolean
  onResubmitPlatform: (v: LedgerVoucher) => void
  onAsyncPushErp: (v: LedgerVoucher) => void
  onSimulatePushTimeout: (v: LedgerVoucher) => void
  onQueryUnknownResult: (v: LedgerVoucher) => void
  onVerifyErpPosted: (v: LedgerVoucher) => void
  onInitiateAdjustment: (v: LedgerVoucher) => void
}

function VoucherDetailContent({
  voucher: selectedVoucher,
  isQueryingErp,
  onApprovePlatform: handleApprovePlatform,
  onRejectPlatform,
  onResubmitPlatform: handleResubmitPlatform,
  onAsyncPushErp: handleAsyncPushErp,
  onSimulatePushTimeout: handleSimulatePushTimeout,
  onQueryUnknownResult: handleQueryUnknownResult,
  onVerifyErpPosted: handleVerifyErpPosted,
  onInitiateAdjustment,
}: VoucherDetailContentProps) {
  const [activeDetailTab, setActiveDetailTab] =
    useState<DetailTabKey>('entries')
  const [focusedEntry, setFocusedEntry] = useState<VoucherEntryLine | null>(
    null
  )
  const [showRejectBox, setShowRejectBox] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  const isBalanced =
    Math.abs(selectedVoucher.totalDebitUsd - selectedVoucher.totalCreditUsd) <
    0.005

  const isBatchLevelSource = selectedVoucher.sourceSamples.some(
    (s) =>
      s.status === '已关联批次' ||
      s.orderNo.toUpperCase().includes('BATCH') ||
      s.sku.includes('批次')
  )

  const handleEntryRowClick = (entry: VoucherEntryLine) => {
    setFocusedEntry(entry)
    setActiveDetailTab('sources')
  }

  const handleRejectSubmit = () => {
    if (onRejectPlatform(selectedVoucher, rejectReason)) {
      setShowRejectBox(false)
      setRejectReason('')
    }
  }

  return (
    <>
                {/* Header */}
                <SheetHeader className='border-b px-6 py-4 pe-12'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <SheetTitle className='font-mono text-base'>
                      {selectedVoucher.voucherNo}
                    </SheetTitle>
                    <Badge
                      variant='outline'
                      className={getChannelBadgeClass(
                        selectedVoucher.channelMode
                      )}
                    >
                      {selectedVoucher.channel} · {selectedVoucher.channelMode}
                    </Badge>
                    <Badge variant='secondary' className='font-normal'>
                      {selectedVoucher.voucherType}
                    </Badge>
                    {formatOpenDiffLabel(selectedVoucher) && (
                      <Badge
                        variant='outline'
                        className={cn(
                          'font-normal',
                          formatOpenDiffLabel(selectedVoucher)?.className
                        )}
                      >
                        {formatOpenDiffLabel(selectedVoucher)?.text}
                      </Badge>
                    )}
                  </div>
                  <SheetDescription className='text-xs'>
                    {selectedVoucher.summary}
                  </SheetDescription>
                </SheetHeader>

                {/* Body */}
                <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
                  {/* 1. 顶部四维状态条（完整分开展示） */}
                  <div className='space-y-2.5'>
                    <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                      <div className='rounded-md border bg-muted/20 p-3'>
                        <div className='text-[11px] text-muted-foreground'>
                          1. 平台审核
                        </div>
                        <div className='mt-1.5'>
                          <Badge
                            variant='outline'
                            className={getPlatformStatusClass(
                              selectedVoucher.platformStatus
                            )}
                          >
                            {selectedVoucher.platformStatus}
                          </Badge>
                        </div>
                      </div>
                      <div className='rounded-md border bg-muted/20 p-3'>
                        <div className='text-[11px] text-muted-foreground'>
                          2. 接口交付
                        </div>
                        <div className='mt-1.5'>
                          <Badge
                            variant='outline'
                            className={getDeliveryStatusClass(
                              selectedVoucher.deliveryStatus
                            )}
                          >
                            {selectedVoucher.deliveryStatus}
                          </Badge>
                        </div>
                      </div>
                      <div className='rounded-md border bg-muted/20 p-3'>
                        <div className='text-[11px] text-muted-foreground'>
                          3. ERP 记账
                        </div>
                        <div className='mt-1.5'>
                          <Badge
                            variant='outline'
                            className={getErpPostingStatusClass(
                              selectedVoucher.erpPostingStatus
                            )}
                          >
                            {selectedVoucher.erpPostingStatus}
                          </Badge>
                        </div>
                      </div>
                      <div className='rounded-md border bg-muted/20 p-3'>
                        <div className='text-[11px] text-muted-foreground'>
                          4. 会计期间 ({selectedVoucher.period})
                        </div>
                        <div className='mt-1.5'>
                          <Badge
                            variant='outline'
                            className={getPeriodStatusClass(
                              selectedVoucher.periodStatus
                            )}
                          >
                            {selectedVoucher.periodStatus}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {selectedVoucher.periodStatus === '关闭' && (
                      <div className='flex items-start gap-2.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200'>
                        <ShieldAlert className='mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400' />
                        <div>
                          <span className='font-semibold'>
                            历史期间已关闭：
                          </span>
                          期间 {selectedVoucher.period}{' '}
                          已关账，严禁覆盖改写原凭证，只能通过「发起调整 / 冲销」在当前开放期间处理。
                        </div>
                      </div>
                    )}

                    {selectedVoucher.deliveryStatus === '结果未知' && (
                      <div className='flex items-start gap-2.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200'>
                        <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
                        <div>
                          <span className='font-semibold'>
                            接口回执超时（结果未知）：
                          </span>
                          严禁直接重推以防重复生成凭证，请使用原请求编号{' '}
                          <span className='font-mono font-medium'>
                            {selectedVoucher.tradeId}
                          </span>{' '}
                          查询 ERP 落单结果。
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. 独立标识区：明确区分「ERP 新增成功」与「财务核实已记账」 */}
                  <div className='rounded-md border bg-card p-3.5'>
                    <div className='mb-2.5 flex flex-wrap items-center justify-between gap-2'>
                      <span className='text-xs font-semibold'>
                        ERP 交付与正式记账标识（严格分离）
                      </span>
                      <span className='text-[11px] text-muted-foreground'>
                        接口返回 ERP ID ≠ 财务核实正式记账
                      </span>
                    </div>
                    <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
                      <div className='rounded border bg-muted/20 px-3 py-2'>
                        <div className='text-[11px] text-muted-foreground'>
                          请求编号 (tradeId)
                        </div>
                        <div className='mt-1 font-mono text-xs font-medium'>
                          {selectedVoucher.tradeId ?? '—（尚未推送）'}
                        </div>
                      </div>
                      <div className='rounded border bg-muted/20 px-3 py-2'>
                        <div className='text-[11px] text-muted-foreground'>
                          ERP 凭证 ID (erpVoucherId · 接口新增)
                        </div>
                        <div className='mt-1 font-mono text-xs font-medium'>
                          {selectedVoucher.erpVoucherId
                            ? `ID ${selectedVoucher.erpVoucherId}`
                            : '—'}
                        </div>
                      </div>
                      <div className='rounded border bg-muted/20 px-3 py-2'>
                        <div className='text-[11px] text-muted-foreground'>
                          正式凭证字号 (officialVoucherNo · 财务核实)
                        </div>
                        <div className='mt-1 font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400'>
                          {selectedVoucher.officialVoucherNo ?? '—（待财务核实）'}
                        </div>
                      </div>
                    </div>
                    {selectedVoucher.erpReceiptNote && (
                      <p className='mt-2.5 text-xs text-muted-foreground'>
                        回执说明：{selectedVoucher.erpReceiptNote}
                      </p>
                    )}
                  </div>

                  {/* 3. 凭证抬头 */}
                  <div className='rounded-md border p-3.5'>
                    <div className='mb-2.5 text-xs font-semibold'>凭证抬头</div>
                    <div className='grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:grid-cols-4'>
                      <div>
                        <div className='text-[11px] text-muted-foreground'>
                          法人主体
                        </div>
                        <div className='mt-0.5 font-medium'>
                          {selectedVoucher.entity}
                        </div>
                      </div>
                      <div>
                        <div className='text-[11px] text-muted-foreground'>
                          账套
                        </div>
                        <div className='mt-0.5 font-medium'>
                          {selectedVoucher.ledgerBook}
                        </div>
                      </div>
                      <div>
                        <div className='text-[11px] text-muted-foreground'>
                          会计期间 / 入账日期
                        </div>
                        <div className='mt-0.5 font-mono'>
                          {selectedVoucher.period} /{' '}
                          {selectedVoucher.postingDate}
                        </div>
                      </div>
                      <div>
                        <div className='text-[11px] text-muted-foreground'>
                          凭证类型
                        </div>
                        <div className='mt-0.5 font-medium'>
                          {selectedVoucher.voucherType}
                        </div>
                      </div>
                      <div className='sm:col-span-2'>
                        <div className='text-[11px] text-muted-foreground'>
                          币种与汇率来源
                        </div>
                        <div className='mt-0.5'>
                          {selectedVoucher.currency}（汇率{' '}
                          {selectedVoucher.exchangeRate.toFixed(2)} ·{' '}
                          {selectedVoucher.rateSource}）
                        </div>
                      </div>
                      <div className='sm:col-span-2'>
                        <div className='text-[11px] text-muted-foreground'>
                          制证规则版本
                        </div>
                        <div className='mt-0.5 font-mono'>
                          {selectedVoucher.ruleVersion}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. 分层内容 Tabs：借贷分录 | 原始依据 | 流转记录 | 来源明细 */}
                  <Tabs
                    value={activeDetailTab}
                    onValueChange={(v) =>
                      setActiveDetailTab(v as DetailTabKey)
                    }
                  >
                    <TabsList className='grid w-full grid-cols-4'>
                      <TabsTrigger value='entries' className='gap-1.5 text-xs'>
                        <Layers className='h-3.5 w-3.5' />
                        借贷分录 ({selectedVoucher.entries.length})
                      </TabsTrigger>
                      <TabsTrigger
                        value='evidences'
                        className='gap-1.5 text-xs'
                      >
                        <FileText className='h-3.5 w-3.5' />
                        原始依据 ({selectedVoucher.evidences.length})
                      </TabsTrigger>
                      <TabsTrigger value='flow' className='gap-1.5 text-xs'>
                        <History className='h-3.5 w-3.5' />
                        流转记录 ({selectedVoucher.flowLogs.length})
                      </TabsTrigger>
                      <TabsTrigger value='sources' className='gap-1.5 text-xs'>
                        <FileSearch className='h-3.5 w-3.5' />
                        来源明细 ({selectedVoucher.sourceSamples.length})
                      </TabsTrigger>
                    </TabsList>

                    {/* Tab 1: 借贷分录 */}
                    <TabsContent value='entries' className='mt-3 space-y-3'>
                      <div className='flex items-center justify-between text-xs'>
                        <span className='text-muted-foreground'>
                          点击任意分录行可穿透查看「来源明细」
                        </span>
                        <Badge
                          variant='outline'
                          className={
                            isBalanced
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                          }
                        >
                          <CheckCircle2 className='mr-1 h-3 w-3' />
                          {isBalanced ? '借贷平衡校验通过' : '借贷不平'}
                        </Badge>
                      </div>

                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40 hover:bg-muted/40'>
                              <TableHead className='whitespace-nowrap text-xs'>
                                科目编码
                              </TableHead>
                              <TableHead className='whitespace-nowrap text-xs'>
                                会计科目
                              </TableHead>
                              <TableHead className='whitespace-nowrap text-xs'>
                                辅助核算
                              </TableHead>
                              <TableHead className='whitespace-nowrap text-xs'>
                                摘要
                              </TableHead>
                              <TableHead className='whitespace-nowrap text-right text-xs'>
                                借方 (USD)
                              </TableHead>
                              <TableHead className='whitespace-nowrap text-right text-xs'>
                                贷方 (USD)
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedVoucher.entries.map((line) => (
                              <TableRow
                                key={line.id}
                                onClick={() => handleEntryRowClick(line)}
                                className='cursor-pointer hover:bg-muted/50'
                                title='点击查看该分录行关联的来源明细'
                              >
                                <TableCell className='whitespace-nowrap font-mono text-xs'>
                                  {line.accountCode}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-xs font-medium'>
                                  {line.accountName}
                                </TableCell>
                                <TableCell className='text-xs text-muted-foreground'>
                                  {line.auxiliary}
                                </TableCell>
                                <TableCell className='text-xs'>
                                  {line.summary}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                                  {line.debitUsd > 0
                                    ? formatUsd(line.debitUsd)
                                    : '—'}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                                  {line.creditUsd > 0
                                    ? formatUsd(line.creditUsd)
                                    : '—'}
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow className='bg-muted/30 font-medium hover:bg-muted/30'>
                              <TableCell colSpan={4} className='text-xs'>
                                合计（借贷平衡）
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                                {formatUsd(selectedVoucher.totalDebitUsd)}
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                                {formatUsd(selectedVoucher.totalCreditUsd)}
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>

                      {selectedVoucher.aiAdvisoryNote && (
                        <div className='flex items-start gap-2.5 rounded-md border border-blue-500/25 bg-blue-500/5 px-3.5 py-2.5 text-xs'>
                          <Sparkles className='mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400' />
                          <div className='space-y-0.5'>
                            <div className='font-medium text-blue-800 dark:text-blue-300'>
                              AI 辅助说明（不参与过账校验）
                            </div>
                            <p className='text-muted-foreground'>
                              {selectedVoucher.aiAdvisoryNote}
                            </p>
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    {/* Tab 2: 原始依据 */}
                    <TabsContent value='evidences' className='mt-3 space-y-2.5'>
                      {selectedVoucher.missingEvidence && (
                        <div className='flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200'>
                          <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0' />
                          <span>缺失依据：{selectedVoucher.missingEvidence}</span>
                        </div>
                      )}

                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40 hover:bg-muted/40'>
                              <TableHead className='text-xs'>依据类型</TableHead>
                              <TableHead className='text-xs'>文件名称</TableHead>
                              <TableHead className='text-xs'>单据编号</TableHead>
                              <TableHead className='text-xs'>状态</TableHead>
                              <TableHead className='text-right text-xs'>
                                操作
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedVoucher.evidences.map((ev) => (
                              <TableRow key={ev.id}>
                                <TableCell className='whitespace-nowrap text-xs font-medium'>
                                  {ev.type}
                                </TableCell>
                                <TableCell className='text-xs'>
                                  {ev.name}
                                </TableCell>
                                <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                                  {ev.refNo}
                                </TableCell>
                                <TableCell className='whitespace-nowrap'>
                                  <Badge
                                    variant='outline'
                                    className={
                                      ev.status === '齐备'
                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                        : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                    }
                                  >
                                    {ev.status}
                                  </Badge>
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-right'>
                                  <div className='inline-flex items-center gap-1'>
                                    <Button
                                      variant='ghost'
                                      size='sm'
                                      className='h-7 gap-1 px-2 text-xs'
                                      onClick={() =>
                                        toast.info(`正在预览凭据：${ev.name}`, {
                                          description: `类型：${ev.type} · 单据号：${ev.refNo}（演示模式）`,
                                        })
                                      }
                                    >
                                      <Eye className='h-3.5 w-3.5' />
                                      预览凭据
                                    </Button>
                                    <Button
                                      variant='ghost'
                                      size='sm'
                                      className='h-7 gap-1 px-2 text-xs'
                                      onClick={() =>
                                        toast.success(
                                          `已触发原件下载（模拟）：${ev.name}`,
                                          {
                                            description:
                                              '演示环境仅模拟下载提示，不生成本地文件。',
                                          }
                                        )
                                      }
                                    >
                                      <Download className='h-3.5 w-3.5' />
                                      下载原件
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>

                    {/* Tab 3: 流转记录 */}
                    <TabsContent value='flow' className='mt-3 space-y-3'>
                      <div className='flex flex-wrap items-center gap-2 rounded-md border bg-muted/20 px-3.5 py-2.5 text-xs'>
                        <span className='text-muted-foreground'>
                          来源批次：
                          <span className='ml-1 font-mono text-foreground'>
                            {selectedVoucher.sourceBatchNo}
                          </span>
                        </span>
                        {selectedVoucher.relatedOriginalVoucherNo && (
                          <span className='text-muted-foreground'>
                            · 关联原凭证：
                            <span className='ml-1 font-mono text-foreground'>
                              {selectedVoucher.relatedOriginalVoucherNo}
                            </span>
                          </span>
                        )}
                        {selectedVoucher.relatedAdjustmentId && (
                          <span className='text-muted-foreground'>
                            · 关联调整单：
                            <span className='ml-1 font-mono text-foreground'>
                              {selectedVoucher.relatedAdjustmentId}
                            </span>
                          </span>
                        )}
                        {selectedVoucher.relatedExceptionNo && (
                          <span className='text-muted-foreground'>
                            · 关联差异单：
                            <span className='ml-1 font-mono text-foreground'>
                              {selectedVoucher.relatedExceptionNo}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className='space-y-3 pl-2'>
                        {selectedVoucher.flowLogs.map((log, idx) => (
                          <div
                            key={log.id}
                            className='relative flex gap-3 pb-3 last:pb-0'
                          >
                            {idx !== selectedVoucher.flowLogs.length - 1 && (
                              <span className='absolute top-5 left-[7px] h-full w-px bg-border' />
                            )}
                            <span className='mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-primary bg-background' />
                            <div className='flex-1 space-y-0.5 text-xs'>
                              <div className='flex flex-wrap items-center gap-2'>
                                <span className='font-medium'>{log.action}</span>
                                <span className='text-muted-foreground'>
                                  {log.actor}
                                </span>
                                <span className='font-mono text-[11px] text-muted-foreground'>
                                  {log.time}
                                </span>
                              </div>
                              <p className='text-muted-foreground'>
                                {log.detail}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    {/* Tab 4: 来源明细 */}
                    <TabsContent value='sources' className='mt-3 space-y-2.5'>
                      {focusedEntry && (
                        <div className='flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-xs'>
                          <div>
                            当前穿透分录：
                            <span className='ml-1 font-mono font-medium'>
                              {focusedEntry.accountCode}
                            </span>{' '}
                            {focusedEntry.accountName} —{' '}
                            <span className='text-muted-foreground'>
                              {focusedEntry.sourceHint}
                            </span>
                          </div>
                          <Button
                            variant='ghost'
                            size='sm'
                            className='h-6 px-2 text-xs'
                            onClick={() => setFocusedEntry(null)}
                          >
                            清除定位
                          </Button>
                        </div>
                      )}

                      {isBatchLevelSource && (
                        <div className='flex items-center gap-2 rounded-md border border-blue-500/30 bg-blue-500/5 px-3 py-2 text-xs text-blue-800 dark:text-blue-200'>
                          <Clock className='h-3.5 w-3.5 shrink-0' />
                          <span>
                            批次级关联，不虚构订单级到账分摊。
                          </span>
                        </div>
                      )}

                      <div className='rounded-md border'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/40 hover:bg-muted/40'>
                              <TableHead className='text-xs'>
                                订单 / 批次号
                              </TableHead>
                              <TableHead className='text-xs'>
                                平台流水 / 回单号
                              </TableHead>
                              <TableHead className='text-xs'>
                                SKU / 说明
                              </TableHead>
                              <TableHead className='text-right text-xs'>
                                金额 (USD)
                              </TableHead>
                              <TableHead className='text-xs'>状态</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedVoucher.sourceSamples.map((s, i) => (
                              <TableRow key={`${s.orderNo}-${i}`}>
                                <TableCell className='whitespace-nowrap font-mono text-xs font-medium'>
                                  {s.orderNo}
                                </TableCell>
                                <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                                  {s.platformTxNo}
                                </TableCell>
                                <TableCell className='text-xs'>
                                  <div>{s.sku}</div>
                                  {s.note && (
                                    <div className='text-[11px] text-muted-foreground'>
                                      {s.note}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                                  {formatUsd(s.amountUsd)}
                                </TableCell>
                                <TableCell className='whitespace-nowrap'>
                                  <Badge
                                    variant='outline'
                                    className='text-[11px] font-normal'
                                  >
                                    {s.status}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>

                {/* Footer：唯一主动作（随状态智能变化，严禁一键审核过账） */}
                <SheetFooter className='flex-col gap-2.5 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between'>
                  {showRejectBox &&
                  (selectedVoucher.platformStatus === '草稿' ||
                    selectedVoucher.platformStatus === '待审核') ? (
                    <div className='flex w-full flex-wrap items-center gap-2'>
                      <Input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder='请输入退回修订原因（必填）...'
                        className='h-8 flex-1 text-xs'
                      />
                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() => {
                          setShowRejectBox(false)
                          setRejectReason('')
                        }}
                      >
                        取消
                      </Button>
                      <Button
                        size='sm'
                        variant='destructive'
                        onClick={handleRejectSubmit}
                      >
                        确认退回
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className='text-xs text-muted-foreground'>
                        {selectedVoucher.periodStatus === '关闭'
                          ? '历史期间已关账，仅支持发起调整或冲销'
                          : selectedVoucher.erpPostingStatus === '已记账'
                            ? '凭证已在 ERP 正式记账，仅支持发起调整或冲销'
                            : selectedVoucher.deliveryStatus === '结果未知'
                              ? '严禁直接重推，请先按原请求号查询 ERP 落单结果'
                              : '审核、推送与财务核实严格分离，禁止一键过账'}
                      </div>

                      <div className='flex flex-wrap items-center justify-end gap-2'>
                        {selectedVoucher.periodStatus === '关闭' ||
                        selectedVoucher.erpPostingStatus === '已记账' ? (
                          <Button
                            size='sm'
                            onClick={() => onInitiateAdjustment(selectedVoucher)}
                          >
                            <RotateCcw className='mr-1.5 h-3.5 w-3.5' />
                            发起调整 / 冲销
                          </Button>
                        ) : selectedVoucher.platformStatus === '草稿' ||
                          selectedVoucher.platformStatus === '待审核' ? (
                          <>
                            <Button
                              size='sm'
                              variant='outline'
                              onClick={() => setShowRejectBox(true)}
                            >
                              <Undo2 className='mr-1.5 h-3.5 w-3.5' />
                              退回修订
                            </Button>
                            <Button
                              size='sm'
                              onClick={() =>
                                handleApprovePlatform(selectedVoucher)
                              }
                            >
                              <CheckCircle2 className='mr-1.5 h-3.5 w-3.5' />
                              平台审核通过
                            </Button>
                          </>
                        ) : selectedVoucher.platformStatus === '已退回' ? (
                          <Button
                            size='sm'
                            onClick={() =>
                              handleResubmitPlatform(selectedVoucher)
                            }
                          >
                            <RefreshCw className='mr-1.5 h-3.5 w-3.5' />
                            重新提交审核
                          </Button>
                        ) : selectedVoucher.deliveryStatus === '发送中' ? (
                          <Button size='sm' disabled>
                            <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
                            异步推送中...
                          </Button>
                        ) : selectedVoucher.deliveryStatus === '结果未知' ? (
                          <Button
                            size='sm'
                            disabled={isQueryingErp}
                            onClick={() =>
                              handleQueryUnknownResult(selectedVoucher)
                            }
                          >
                            {isQueryingErp ? (
                              <Loader2 className='mr-1.5 h-3.5 w-3.5 animate-spin' />
                            ) : (
                              <FileSearch className='mr-1.5 h-3.5 w-3.5' />
                            )}
                            按原请求号查询 ERP 结果
                          </Button>
                        ) : selectedVoucher.platformStatus === '已审核' &&
                          (selectedVoucher.deliveryStatus === '未推送' ||
                            selectedVoucher.deliveryStatus === '失败') ? (
                          <>
                            <Button
                              size='sm'
                              variant='outline'
                              onClick={() =>
                                handleSimulatePushTimeout(selectedVoucher)
                              }
                            >
                              <Clock className='mr-1.5 h-3.5 w-3.5' />
                              模拟推送超时
                            </Button>
                            <Button
                              size='sm'
                              onClick={() =>
                                handleAsyncPushErp(selectedVoucher)
                              }
                            >
                              <Send className='mr-1.5 h-3.5 w-3.5' />
                              推送至财务 ERP（异步）
                            </Button>
                          </>
                        ) : selectedVoucher.deliveryStatus === '已接收' ? (
                          <Button
                            size='sm'
                            onClick={() =>
                              handleVerifyErpPosted(selectedVoucher)
                            }
                          >
                            <FileCheck2 className='mr-1.5 h-3.5 w-3.5' />
                            模拟财务核验（确认已记账）
                          </Button>
                        ) : null}
                      </div>
                    </>
                  )}
                </SheetFooter>
    </>
  )
}
