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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatUsd } from '../utils'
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

type DetailTabKey = 'entries' | 'evidences' | 'flow'

interface ColumnVisibility {
  bizDate: boolean
  channel: boolean
  summary: boolean
  amount: boolean
  progress: boolean
  postingDate: boolean
  voucherType: boolean
  diff: boolean
  erpVoucherId: boolean
  officialVoucherNo: boolean
  periodStatus: boolean
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  bizDate: true,
  channel: true,
  summary: true,
  amount: true,
  progress: true,
  postingDate: false,
  voucherType: false,
  diff: false,
  erpVoucherId: false,
  officialVoucherNo: false,
  periodStatus: false,
}

const COLUMN_LABELS: Record<keyof ColumnVisibility, string> = {
  bizDate: '业务日期',
  channel: '渠道',
  summary: '摘要',
  amount: '原币金额',
  progress: '当前进度',
  postingDate: '入账日期',
  voucherType: '凭证类型',
  diff: '关联差异',
  erpVoucherId: 'ERP ID',
  officialVoucherNo: '正式凭证字号',
  periodStatus: '期间状态',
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

function getUnifiedProgressStatus(voucher: LedgerVoucher): {
  label: string
  detailLabel: string
  tone: StatusDotTone
} {
  if (voucher.periodStatus === '关闭') {
    return {
      label: '期间已关闭',
      detailLabel: '历史期间已关账，禁止覆盖改写',
      tone: 'neutral',
    }
  }
  if (voucher.erpPostingStatus === '已冲销') {
    return {
      label: '已冲销',
      detailLabel: '原凭证已反向冲销',
      tone: 'neutral',
    }
  }
  if (voucher.erpPostingStatus === '已记账') {
    return {
      label: '已核实记账',
      detailLabel: voucher.officialVoucherNo
        ? `已核实正式字号 ${voucher.officialVoucherNo}`
        : '财务已核实 ERP 正式记账',
      tone: 'success',
    }
  }
  if (voucher.deliveryStatus === '结果未知') {
    return {
      label: '结果未知',
      detailLabel: '结果未知 · 需按原请求号查询 ERP 落单结果',
      tone: 'danger',
    }
  }
  if (voucher.deliveryStatus === '失败') {
    return {
      label: '推送失败',
      detailLabel: 'ERP 推送失败，请检查回执后重试',
      tone: 'danger',
    }
  }
  if (voucher.deliveryStatus === '发送中') {
    return {
      label: '发送中',
      detailLabel: '异步推送中，等待 ERP 回执',
      tone: 'info',
    }
  }
  if (voucher.deliveryStatus === '已接收') {
    return {
      label: '待核实记账',
      detailLabel: 'ERP 接口已创建 · 待财务核实正式记账',
      tone: 'info',
    }
  }
  if (voucher.platformStatus === '已作废') {
    return {
      label: '已作废',
      detailLabel: '平台草稿已作废',
      tone: 'neutral',
    }
  }
  if (voucher.platformStatus === '已退回') {
    return {
      label: '已退回',
      detailLabel: '审核退回，待修订后重新提交',
      tone: 'warning',
    }
  }
  if (voucher.platformStatus === '已审核') {
    return {
      label: '已审核待推',
      detailLabel: '平台审核已通过，可推送至财务 ERP',
      tone: 'info',
    }
  }
  if (voucher.platformStatus === '待审核') {
    return {
      label: '待审核',
      detailLabel: '待财务主管平台审核',
      tone: 'warning',
    }
  }
  return {
    label: '草稿',
    detailLabel: '凭证草稿，待平台审核',
    tone: 'neutral',
  }
}

function getPlatformStatusTone(status: PlatformAuditStatus): StatusDotTone {
  switch (status) {
    case '已审核':
      return 'success'
    case '待审核':
      return 'warning'
    case '已退回':
      return 'danger'
    case '草稿':
    case '已作废':
      return 'neutral'
  }
}

function getDeliveryStatusTone(status: ErpDeliveryStatus): StatusDotTone {
  switch (status) {
    case '已接收':
    case '发送中':
      return 'info'
    case '结果未知':
    case '失败':
      return 'danger'
    case '未推送':
      return 'neutral'
  }
}

function getErpPostingStatusTone(status: ErpPostingStatus): StatusDotTone {
  switch (status) {
    case '已记账':
      return 'success'
    case '已冲销':
      return 'neutral'
    case '未确认':
    case '未记账':
      return 'warning'
  }
}

function getPeriodStatusTone(status: AccountingPeriodStatus): StatusDotTone {
  switch (status) {
    case '开放':
      return 'success'
    case '关闭':
      return 'neutral'
    case '状态未知':
      return 'warning'
  }
}

function formatOpenDiffInfo(voucher: LedgerVoucher): {
  text: string
  tone: StatusDotTone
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
      tone: 'warning',
    }
  }
  if (voucher.openDiffDirection === '剩余应收') {
    return {
      text: `少收 ${amt}${statusSuffix}`,
      tone: 'danger',
    }
  }
  return {
    text: `争议 ${amt}${statusSuffix}`,
    tone: 'warning',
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

        {/* 主表格：默认 7 列，1440px 零横向溢出，无固定列遮挡 */}
        <div className='rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow className='bg-muted/40 hover:bg-muted/40'>
                <TableHead className='whitespace-nowrap'>
                  草稿号 / 凭证号
                </TableHead>
                {visibleCols.bizDate && (
                  <TableHead className='whitespace-nowrap'>业务日期</TableHead>
                )}
                {visibleCols.postingDate && (
                  <TableHead className='whitespace-nowrap'>入账日期</TableHead>
                )}
                {visibleCols.channel && (
                  <TableHead className='whitespace-nowrap'>渠道</TableHead>
                )}
                {visibleCols.voucherType && (
                  <TableHead className='whitespace-nowrap'>凭证类型</TableHead>
                )}
                {visibleCols.summary && (
                  <TableHead className='whitespace-nowrap'>摘要</TableHead>
                )}
                {visibleCols.amount && (
                  <TableHead className='whitespace-nowrap text-right'>
                    原币金额 (USD)
                  </TableHead>
                )}
                {visibleCols.progress && (
                  <TableHead className='whitespace-nowrap'>当前进度</TableHead>
                )}
                {visibleCols.erpVoucherId && (
                  <TableHead className='whitespace-nowrap'>ERP ID</TableHead>
                )}
                {visibleCols.officialVoucherNo && (
                  <TableHead className='whitespace-nowrap'>
                    正式凭证字号
                  </TableHead>
                )}
                {visibleCols.periodStatus && (
                  <TableHead className='whitespace-nowrap'>期间状态</TableHead>
                )}
                {visibleCols.diff && (
                  <TableHead className='whitespace-nowrap'>关联差异</TableHead>
                )}
                <TableHead className='w-[64px] whitespace-nowrap text-right'>
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVouchers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={13}
                    className='h-24 text-center text-sm text-muted-foreground'
                  >
                    未找到符合条件的凭证记录
                  </TableCell>
                </TableRow>
              ) : (
                filteredVouchers.map((voucher) => {
                  const progress = getUnifiedProgressStatus(voucher)
                  const diffInfo = formatOpenDiffInfo(voucher)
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
                      {visibleCols.bizDate && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums'>
                          {voucher.bizDate}
                        </TableCell>
                      )}
                      {visibleCols.postingDate && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums'>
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
                        <TableCell className='max-w-[220px] whitespace-nowrap text-xs'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='block max-w-[220px] truncate text-foreground'>
                                {voucher.summary}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent
                              side='top'
                              className='max-w-sm text-xs leading-relaxed'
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
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className='inline-flex cursor-default'>
                                <StatusDot
                                  tone={progress.tone}
                                  label={progress.label}
                                />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent
                              side='top'
                              className='max-w-xs space-y-0.5 text-xs'
                            >
                              <div>{progress.detailLabel}</div>
                              {voucher.erpVoucherId && (
                                <div className='font-mono text-[11px] text-muted-foreground'>
                                  ERP ID: {voucher.erpVoucherId}
                                </div>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                      )}
                      {visibleCols.erpVoucherId && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {voucher.erpVoucherId
                            ? `ID ${voucher.erpVoucherId}`
                            : '—'}
                        </TableCell>
                      )}
                      {visibleCols.officialVoucherNo && (
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {voucher.officialVoucherNo ?? '—'}
                        </TableCell>
                      )}
                      {visibleCols.periodStatus && (
                        <TableCell className='whitespace-nowrap'>
                          <StatusDot
                            tone={getPeriodStatusTone(voucher.periodStatus)}
                            label={`${voucher.period} · ${voucher.periodStatus}`}
                          />
                        </TableCell>
                      )}
                      {visibleCols.diff && (
                        <TableCell className='whitespace-nowrap text-xs'>
                          {diffInfo ? (
                            <StatusDot
                              tone={diffInfo.tone}
                              label={diffInfo.text}
                            />
                          ) : (
                            <span className='text-muted-foreground'>—</span>
                          )}
                        </TableCell>
                      )}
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
          <SheetContent side='right' size='l2'>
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
    setActiveDetailTab('evidences')
  }

  const handleRejectSubmit = () => {
    if (onRejectPlatform(selectedVoucher, rejectReason)) {
      setShowRejectBox(false)
      setRejectReason('')
    }
  }

  const unifiedProgress = getUnifiedProgressStatus(selectedVoucher)
  const openDiffInfo = formatOpenDiffInfo(selectedVoucher)

  return (
    <>
      {/* Header */}
      <SheetHeader className='border-b px-6 py-4 pe-12'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <SheetTitle className='font-mono text-base'>
            {selectedVoucher.voucherNo}
          </SheetTitle>
          <StatusDot
            tone={unifiedProgress.tone}
            label={unifiedProgress.label}
          />
          <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
            {selectedVoucher.channel} · {selectedVoucher.channelMode}
          </span>
          <span className='rounded bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground'>
            {selectedVoucher.voucherType}
          </span>
          {openDiffInfo && (
            <StatusDot tone={openDiffInfo.tone} label={openDiffInfo.text} />
          )}
        </div>
        <SheetDescription className='text-xs'>
          {selectedVoucher.summary}
        </SheetDescription>
      </SheetHeader>

      {/* L3 抽屉内 Tabs：抬头与借贷分录 | 原始依据 | 流转与 ERP 回执 */}
      <Tabs
        value={activeDetailTab}
        onValueChange={(v) => setActiveDetailTab(v as DetailTabKey)}
        className='flex flex-1 flex-col overflow-hidden'
      >
        <div className='border-b bg-muted/20 px-6 py-2'>
          <TabsList className='grid w-full max-w-lg grid-cols-3'>
            <TabsTrigger value='entries' className='gap-1.5 text-xs'>
              <Layers className='h-3.5 w-3.5' />
              抬头与借贷分录 ({selectedVoucher.entries.length})
            </TabsTrigger>
            <TabsTrigger value='evidences' className='gap-1.5 text-xs'>
              <FileText className='h-3.5 w-3.5' />
              原始依据 ({selectedVoucher.evidences.length + selectedVoucher.sourceSamples.length})
            </TabsTrigger>
            <TabsTrigger value='flow' className='gap-1.5 text-xs'>
              <History className='h-3.5 w-3.5' />
              流转与 ERP 回执 ({selectedVoucher.flowLogs.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <div className='flex-1 overflow-y-auto px-6 py-5'>
          {/* L3 Tab 1: 抬头与借贷分录 */}
          <TabsContent value='entries' className='mt-0 space-y-5'>
            {/* 四维状态条（完整分开展示，去胶囊化） */}
            <div className='space-y-2.5'>
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                <div className='rounded-md border bg-muted/20 p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    1. 平台审核
                  </div>
                  <div className='mt-1.5'>
                    <StatusDot
                      tone={getPlatformStatusTone(
                        selectedVoucher.platformStatus
                      )}
                      label={selectedVoucher.platformStatus}
                    />
                  </div>
                </div>
                <div className='rounded-md border bg-muted/20 p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    2. 接口交付
                  </div>
                  <div className='mt-1.5'>
                    <StatusDot
                      tone={getDeliveryStatusTone(
                        selectedVoucher.deliveryStatus
                      )}
                      label={selectedVoucher.deliveryStatus}
                    />
                  </div>
                </div>
                <div className='rounded-md border bg-muted/20 p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    3. ERP 记账
                  </div>
                  <div className='mt-1.5'>
                    <StatusDot
                      tone={getErpPostingStatusTone(
                        selectedVoucher.erpPostingStatus
                      )}
                      label={selectedVoucher.erpPostingStatus}
                    />
                  </div>
                </div>
                <div className='rounded-md border bg-muted/20 p-3'>
                  <div className='text-[11px] text-muted-foreground'>
                    4. 会计期间 ({selectedVoucher.period})
                  </div>
                  <div className='mt-1.5'>
                    <StatusDot
                      tone={getPeriodStatusTone(selectedVoucher.periodStatus)}
                      label={selectedVoucher.periodStatus}
                    />
                  </div>
                </div>
              </div>

              {selectedVoucher.periodStatus === '关闭' && (
                <div className='flex items-start gap-2.5 rounded-md border border-rose-500/30 bg-rose-500/5 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200'>
                  <ShieldAlert className='mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400' />
                  <div>
                    <span className='font-semibold'>历史期间已关闭：</span>
                    期间 {selectedVoucher.period}{' '}
                    已关账，严禁覆盖改写原凭证，只能通过「发起调整 /
                    冲销」在当前开放期间处理。
                  </div>
                </div>
              )}

              {selectedVoucher.deliveryStatus === '结果未知' && (
                <div className='flex items-start gap-2.5 rounded-md border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200'>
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

            {/* 凭证抬头 */}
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
                  <div className='text-[11px] text-muted-foreground'>账套</div>
                  <div className='mt-0.5 font-medium'>
                    {selectedVoucher.ledgerBook}
                  </div>
                </div>
                <div>
                  <div className='text-[11px] text-muted-foreground'>
                    会计期间 / 入账日期
                  </div>
                  <div className='mt-0.5 font-mono'>
                    {selectedVoucher.period} / {selectedVoucher.postingDate}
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

            {/* 借贷分录 */}
            <div className='space-y-3'>
              <div className='flex items-center justify-between text-xs'>
                <span className='text-muted-foreground'>
                  点击任意分录行可穿透查看「原始依据与来源明细」
                </span>
                <StatusDot
                  tone={isBalanced ? 'success' : 'danger'}
                  label={isBalanced ? '借贷平衡校验通过' : '借贷不平'}
                />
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
                        title='点击查看该分录行关联的原始依据与来源明细'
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
                          {line.debitUsd > 0 ? formatUsd(line.debitUsd) : '—'}
                        </TableCell>
                        <TableCell className='whitespace-nowrap text-right font-mono text-xs tabular-nums'>
                          {line.creditUsd > 0 ? formatUsd(line.creditUsd) : '—'}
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
                <div className='flex items-start gap-2.5 rounded-md border bg-muted/20 px-3.5 py-2.5 text-xs'>
                  <Sparkles className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground' />
                  <div className='space-y-0.5'>
                    <div className='font-medium text-foreground'>
                      AI 辅助说明（不参与过账校验）
                    </div>
                    <p className='text-muted-foreground'>
                      {selectedVoucher.aiAdvisoryNote}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* L3 Tab 2: 原始依据（附件凭据 + 来源明细样本） */}
          <TabsContent value='evidences' className='mt-0 space-y-5'>
            <div className='space-y-2.5'>
              <div className='text-xs font-semibold'>原始凭据清单</div>
              {selectedVoucher.missingEvidence && (
                <div className='flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-200'>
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
                      <TableHead className='text-right text-xs'>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedVoucher.evidences.map((ev) => (
                      <TableRow key={ev.id}>
                        <TableCell className='whitespace-nowrap text-xs font-medium'>
                          {ev.type}
                        </TableCell>
                        <TableCell className='text-xs'>{ev.name}</TableCell>
                        <TableCell className='whitespace-nowrap font-mono text-xs text-muted-foreground'>
                          {ev.refNo}
                        </TableCell>
                        <TableCell className='whitespace-nowrap'>
                          <StatusDot
                            tone={ev.status === '齐备' ? 'success' : 'danger'}
                            label={ev.status}
                          />
                        </TableCell>
                        <TableCell className='whitespace-nowrap text-right'>
                          <div className='inline-flex items-center gap-1'>
                            <Button
                              variant='ghost'
                              size='sm'
                              className='h-7 gap-1 px-2 text-xs'
                              onClick={() =>
                                toast.info(`正在预览凭据：${ev.name}`, {
                                  description: `类型：${ev.type} · 单据号：${ev.refNo}`,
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
                                toast.success(`已触发原件下载：${ev.name}`, {
                                  description: '当前环境仅展示下载交互反馈。',
                                })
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
            </div>

            <div className='space-y-2.5'>
              <div className='text-xs font-semibold'>
                来源单据明细（{selectedVoucher.sourceSamples.length} 笔）
              </div>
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
                <div className='flex items-center gap-2 rounded-md border bg-muted/20 px-3 py-2 text-xs text-muted-foreground'>
                  <Clock className='h-3.5 w-3.5 shrink-0' />
                  <span>批次级关联，不虚构订单级到账分摊。</span>
                </div>
              )}

              <div className='rounded-md border'>
                <Table>
                  <TableHeader>
                    <TableRow className='bg-muted/40 hover:bg-muted/40'>
                      <TableHead className='text-xs'>订单 / 批次号</TableHead>
                      <TableHead className='text-xs'>
                        平台流水 / 回单号
                      </TableHead>
                      <TableHead className='text-xs'>SKU / 说明</TableHead>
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
                          <span className='rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground'>
                            {s.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* L3 Tab 3: 流转与 ERP 回执 */}
          <TabsContent value='flow' className='mt-0 space-y-5'>
            {/* 独立标识区：明确区分「ERP 新增成功」与「财务核实已记账」 */}
            <div className='rounded-md border bg-card p-3.5'>
              <div className='mb-2.5 flex flex-wrap items-center justify-between gap-2'>
                <span className='text-xs font-semibold'>
                  ERP 交付与正式记账标识（严格分离）
                </span>
                <span className='text-[11px] text-muted-foreground'>
                  异步回执接口说明：接口返回 ERP ID ≠ 财务核实正式记账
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
                    ERP 凭证 ID (接口新增)
                  </div>
                  <div className='mt-1 font-mono text-xs font-medium'>
                    {selectedVoucher.erpVoucherId
                      ? `ID ${selectedVoucher.erpVoucherId}`
                      : '—'}
                  </div>
                </div>
                <div className='rounded border bg-muted/20 px-3 py-2'>
                  <div className='text-[11px] text-muted-foreground'>
                    正式凭证字号 (财务核实)
                  </div>
                  <div className='mt-1 font-mono text-xs font-medium text-foreground'>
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
                      <span className='text-muted-foreground'>{log.actor}</span>
                      <span className='font-mono text-[11px] text-muted-foreground'>
                        {log.time}
                      </span>
                    </div>
                    <p className='text-muted-foreground'>{log.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </div>
      </Tabs>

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
